import { Worker } from "bullmq";
import { VoiceProviderFactory } from "./providers/voice-provider-factory.js";
import { CampaignModel } from "../../models/Campaign.js";
import { MessageLogModel } from "../../models/MessageLog.js";

export const voiceCampaignWorker = new Worker(
  "voice-campaigns",
  async (job) => {
    const { campaignId, scheduledAt, webhookBaseUrl } = job.data;
    
    const campaign = await CampaignModel.findById(campaignId);
    
    if (!campaign) {
      throw new Error(`Campaign ${campaignId} not found`);
    }

    if (scheduledAt && new Date(scheduledAt) > new Date()) {
      return; // Handled by delay
    }

    const providerName = campaign.provider || "twilio";
    const provider = VoiceProviderFactory.getProvider(providerName);
    
    // In production, the API URL would be something like env(BASE_URL)
    const baseUrl = webhookBaseUrl || `http://localhost:${process.env.COMPOSER_PORT || 3020}`;

    const logs = await MessageLogModel.find({ campaignId, status: "pending" });

    if (logs && logs.length > 0) {
      for (const log of logs) {
        try {
          const result = await provider.makeCall(
            log.contact, 
            campaign.audioUrl || null,
            campaign.message || null,
            baseUrl,
            campaign.providerConfig,
            { campaignId }
          );
          
          await MessageLogModel.findByIdAndUpdate(log._id, {
            status: result.status, // e.g. "pending" or "queued"
            providerId: result.callId
          });
        } catch (error: any) {
          await MessageLogModel.findByIdAndUpdate(log._id, {
            status: "failed",
            error: error.message
          });
        }
      }
    }

    await CampaignModel.findByIdAndUpdate(campaignId, { status: "completed" });
  },
  {
    connection: {
      host: process.env.COMPOSER_REDIS_HOST || "localhost",
      port: parseInt(process.env.COMPOSER_REDIS_PORT || "6379", 10),
    },
    concurrency: 5, // Limit concurrency for calls
  }
);
