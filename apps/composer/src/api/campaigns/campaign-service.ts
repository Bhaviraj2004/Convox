import { CampaignModel } from "../../models/Campaign.js";
import { MessageLogModel } from "../../models/MessageLog.js";
import { SegmentModel } from "../../models/Segment.js";
import { SmsReplyModel } from "../../models/SmsReply.js";
import { standaloneCampaignQueue } from "./campaign-queue.js";
import { voiceCampaignQueue } from "../voice/voice-queue.js";
import { emailCampaignQueue } from "../email/email-queue.js";
import { lineCampaignQueue } from "../line/line-queue.js";

export class CampaignService {
  /**
   * Fetch all campaigns
   */
  async getAllCampaigns() {
    const campaigns = await CampaignModel.find()
      .sort({ createdAt: -1 })
      .lean();
      
    // Populate counts for each campaign
    const populated = await Promise.all(campaigns.map(async (camp: any) => {
      const logsCount = await MessageLogModel.countDocuments({ campaignId: camp._id });
      return {
        ...camp,
        id: camp._id.toString(), // Normalize to id
        _count: { logs: logsCount }
      };
    }));
    return populated;
  }

  /**
   * Create and start a campaign
   */
  async createCampaign(payload: any) {
    const { name, platform, message, contacts, segmentId, audioUrl, metaToken, adminId, isTemplate, templateLanguage, messageTag, provider, providerConfig, scheduledAt, subject } = payload;

    // 1. Create the campaign
    const campaign = await CampaignModel.create({
      name,
      platform,
      message,
      metaToken: metaToken || undefined,
      adminId: adminId || undefined,
      provider: provider || undefined,
      providerConfig: providerConfig || undefined,
      isTemplate: isTemplate || false,
      templateLanguage: templateLanguage || undefined,
      messageTag: messageTag || undefined,
      audioUrl: audioUrl || undefined,
      segmentId: segmentId || undefined,
      subject: subject || undefined,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      status: scheduledAt ? "scheduled" : "running"
    });

    // 2. Resolve Contacts
    let contactList: string[] = [];
    
    if (segmentId) {
      const segment: any = await SegmentModel.findById(segmentId).populate('contacts');
      if (!segment) throw new Error("Segment not found");
      
      contactList = segment.contacts.map((c: any) => {
        if (platform === 'email') return c.email;
        if (platform === 'line') return c.lineId;
        return c.phone;
      }).filter(Boolean) as string[];
    } else if (contacts && contacts === 'all_audience') {
      contactList = ['all_audience'];
    } else if (contacts) {
      contactList = contacts
        .split(/[\n,]+/)
        .map((c: string) => c.trim())
        .filter((c: string) => c.length > 0);
    }

    // 3. Create logs for each contact
    if (contactList.length > 0) {
      const logs = contactList.map((contact: string) => ({
        campaignId: campaign._id,
        contact,
        status: "pending"
      }));
      await MessageLogModel.insertMany(logs);
    }

    // 4. Enqueue BullMQ job based on platform
    let delay = 0;
    if (scheduledAt) {
      delay = new Date(scheduledAt).getTime() - Date.now();
      if (delay < 0) delay = 0;
    }

    const jobOptions = delay > 0 ? { delay } : {};
    const campaignIdStr = campaign._id.toString();

    if (platform === "voice") {
      await voiceCampaignQueue.add("sendBulkCalls", { campaignId: campaignIdStr }, jobOptions);
    } else if (platform === "email") {
      await emailCampaignQueue.add("sendBulkEmails", { campaignId: campaignIdStr }, jobOptions);
    } else if (platform === "line") {
      await lineCampaignQueue.add("sendBulkLine", { campaignId: campaignIdStr }, jobOptions);
    } else {
      await standaloneCampaignQueue.add("sendBulkMessages", { campaignId: campaignIdStr }, jobOptions);
    }
    
    return { campaign, totalContacts: contactList.length };
  }

  /**
   * Update campaign status (Pause, Cancel, Resume, Retry)
   */
  async updateStatus(id: string, status: string) {
    const campaign = await CampaignModel.findById(id);
    if (!campaign) throw new Error("Not found");

    if (status === "retry") {
      // Find failed logs and retry them
      await MessageLogModel.updateMany(
        { campaignId: id, status: "failed" },
        { $set: { status: "pending", error: null } }
      );
      await CampaignModel.findByIdAndUpdate(id, { status: "running" });
      
      // Re-enqueue the job
      if (campaign.platform === "voice") await voiceCampaignQueue.add("sendBulkCalls", { campaignId: id });
      else if (campaign.platform === "email") await emailCampaignQueue.add("sendBulkEmails", { campaignId: id });
      else if (campaign.platform === "line") await lineCampaignQueue.add("sendBulkLine", { campaignId: id });
      else await standaloneCampaignQueue.add("sendBulkMessages", { campaignId: id });
      
      return { success: true, message: "Retrying failed messages" };
    }

    await CampaignModel.findByIdAndUpdate(id, { status });
    return { success: true, status };
  }

  /**
   * Get Campaign Analytics
   */
  async getAnalytics(id: string) {
    const campaign = await CampaignModel.findById(id);
    if (!campaign) throw new Error("Campaign not found");

    const logs = await MessageLogModel.find({ campaignId: id }).lean();
    const repliesCount = await SmsReplyModel.countDocuments({ campaignId: id });

    const totalLogs = logs.length;
    let analytics: any = {
      platform: campaign.platform,
      totalContacts: totalLogs,
      status: campaign.status,
    };

    if (campaign.platform === 'voice') {
      const answered = logs.filter((l: any) => l.status === 'answered').length;
      const failed = logs.filter((l: any) => ['failed', 'busy', 'no-answer'].includes(l.status)).length;
      const conversions = logs.filter((l: any) => l.ivrResponse != null).length;
      
      analytics.metrics = [
        { label: "Calls Made", value: totalLogs },
        { label: "Calls Answered", value: answered },
        { label: "Calls Failed", value: failed },
        { label: "Replies", value: 0 },
        { label: "Responses", value: conversions },
        { label: "Conversions", value: conversions }
      ];
    } else {
      const delivered = logs.filter((l: any) => ['delivered', 'success', 'read'].includes(l.status)).length;
      const failed = logs.filter((l: any) => l.status === 'failed').length;
      const sent = totalLogs > 0 ? totalLogs - failed : 0; 

      analytics.metrics = [
        { label: "Messages Sent", value: sent },
        { label: "Messages Delivered", value: delivered },
        { label: "Messages Failed", value: failed },
        { label: "Replies", value: repliesCount },
        { label: "Responses", value: repliesCount },
        { label: "Conversions", value: repliesCount }
      ];
    }

    return analytics;
  }
}

export const campaignService = new CampaignService();
