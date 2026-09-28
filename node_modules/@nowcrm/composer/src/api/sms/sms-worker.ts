import { Worker } from "bullmq";
import { SmsProviderFactory } from "./providers/provider-factory.js";
import { CampaignModel } from "../../models/Campaign.js";
import { MessageLogModel } from "../../models/MessageLog.js";
import { SegmentModel } from "../../models/Segment.js";

export const smsCampaignWorker = new Worker(
  "sms-campaigns",
  async (job) => {
    const { campaignId, scheduledAt } = job.data;
    
    const campaign = await CampaignModel.findById(campaignId);

    if (!campaign) {
      throw new Error(`Campaign ${campaignId} not found`);
    }

    // Check if we need to schedule this
    if (scheduledAt && new Date(scheduledAt) > new Date()) {
      // It should be handled by BullMQ delay, but if not we can re-enqueue
      return;
    }

    const providerName = campaign.provider || "twilio";
    const provider = SmsProviderFactory.getProvider(providerName, campaign.providerConfig);

    // If campaign is segment-based
    if (campaign.segmentId) {
      const segment: any = await SegmentModel.findById(campaign.segmentId).populate('contacts');
      if (segment && segment.contacts) {
        for (const contact of segment.contacts) {
          if (!contact.phone) continue;
          try {
            const result = await provider.sendSms(contact.phone, campaign.message, { campaignId });
            
            await MessageLogModel.create({
              campaignId: campaign._id,
              contact: contact.phone,
              status: result.status,
            });
          } catch (error: any) {
            await MessageLogModel.create({
              campaignId: campaign._id,
              contact: contact.phone,
              status: "failed",
              error: error.message
            });
          }
        }
      }
    } else {
      // Support legacy way where contacts were attached to message logs directly
      const pendingLogs = await MessageLogModel.find({
        campaignId, status: "pending"
      });

      for (const log of pendingLogs) {
        try {
          const result = await provider.sendSms(log.contact, campaign.message, { campaignId });
          await MessageLogModel.findByIdAndUpdate(log._id, { status: result.status });
        } catch (error: any) {
          await MessageLogModel.findByIdAndUpdate(log._id, { status: "failed", error: error.message });
        }
      }
    }

    await CampaignModel.findByIdAndUpdate(campaign._id, { status: "completed" });
  },
  {
    connection: {
      host: process.env.COMPOSER_REDIS_HOST || "localhost",
      port: parseInt(process.env.COMPOSER_REDIS_PORT || "6379", 10),
    },
  }
);
