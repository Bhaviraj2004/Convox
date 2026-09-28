import { Worker } from "bullmq";
import { env } from "@/common/utils/env-config";
import { logger } from "@/server";
import fetch from "node-fetch";
import { CampaignModel } from "../../models/Campaign.js";
import { MessageLogModel } from "../../models/MessageLog.js";
import { ContactModel } from "../../models/Contact.js";

export const lineCampaignWorker = new Worker(
  "lineCampaignQueue",
  async (job) => {
    const { campaignId } = job.data;
    
    logger.info(`Starting processing for LINE campaign: ${campaignId}`);

    const campaign = await CampaignModel.findById(campaignId);

    if (!campaign || !campaign.metaToken) {
      logger.error(`Campaign ${campaignId} missing LINE Channel Access Token`);
      return;
    }

    const logs = await MessageLogModel.find({ campaignId, status: "pending" });

    const { metaToken: channelAccessToken, providerConfig, message } = campaign;
    
    let config: any = {};
    try {
      config = JSON.parse(providerConfig || "{}");
    } catch (e) {
      logger.warn("No valid JSON providerConfig found, defaulting to broadcast");
    }

    const mode = config.broadcastMode || "broadcast";
    const hasPersonalization = message.includes("{{");

    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${channelAccessToken}`
    };

    let baseMessage: any = { type: "text", text: message };

    if (config.imageUrl || config.buttonText) {
      baseMessage = {
        type: "template",
        altText: message.substring(0, 400),
        template: {
          type: "buttons",
          thumbnailImageUrl: config.imageUrl || undefined,
          title: config.buttonText ? "Notification" : undefined,
          text: message.substring(0, 160),
          actions: [
            {
              type: "uri",
              label: (config.buttonText || "Click Here").substring(0, 20),
              uri: config.buttonUrl || "https://line.me"
            }
          ]
        }
      };
    }

    try {
      if (mode === "broadcast") {
        const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
          method: "POST",
          headers,
          body: JSON.stringify({ messages: [baseMessage] })
        });
        
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`LINE Broadcast API Error: ${errText}`);
        }
        
        await MessageLogModel.updateMany(
          { campaignId },
          { $set: { status: "sent" } }
        );

      } else if (mode === "multicast") {
        
        const contactRecords = await ContactModel.find({
          lineId: { $in: logs.map((l: any) => l.contact) }
        });

        const activeLogs: any[] = [];
        const optOutLogs: any[] = [];
        
        for (const log of logs) {
          const cRecord = contactRecords.find((c: any) => c.lineId === log.contact);
          if (cRecord?.isOptedOut) {
            optOutLogs.push(log._id);
          } else {
            activeLogs.push({ log, cRecord });
          }
        }

        if (optOutLogs.length > 0) {
          await MessageLogModel.updateMany(
            { _id: { $in: optOutLogs } },
            { $set: { status: "failed", error: "User opted out" } }
          );
        }

        if (hasPersonalization || baseMessage.type === "template") {
          for (const item of activeLogs) {
            let finalMsg = JSON.parse(JSON.stringify(baseMessage)); 
            if (finalMsg.type === "text") {
              finalMsg.text = finalMsg.text.replace(/{{firstName}}/g, item.cRecord?.firstName || "Friend");
              finalMsg.text = finalMsg.text.replace(/{{lastName}}/g, item.cRecord?.lastName || "");
            } else if (finalMsg.type === "template") {
              finalMsg.template.text = finalMsg.template.text.replace(/{{firstName}}/g, item.cRecord?.firstName || "Friend");
              finalMsg.altText = finalMsg.altText.replace(/{{firstName}}/g, item.cRecord?.firstName || "Friend");
            }

            const res = await fetch("https://api.line.me/v2/bot/message/push", {
              method: "POST",
              headers,
              body: JSON.stringify({ to: item.log.contact, messages: [finalMsg] })
            });

            if (!res.ok) {
              const errText = await res.text();
              await MessageLogModel.findByIdAndUpdate(item.log._id, { status: "failed", error: errText });
            } else {
              await MessageLogModel.findByIdAndUpdate(item.log._id, { status: "sent" });
            }
          }
        } else {
          const CHUNK_SIZE = 500;
          const activeIds = activeLogs.map(a => a.log.contact);
          
          for (let i = 0; i < activeIds.length; i += CHUNK_SIZE) {
            const chunk = activeIds.slice(i, i + CHUNK_SIZE);
            
            const res = await fetch("https://api.line.me/v2/bot/message/multicast", {
              method: "POST",
              headers,
              body: JSON.stringify({ to: chunk, messages: [baseMessage] })
            });

            if (!res.ok) {
              const errText = await res.text();
              logger.error(`Multicast chunk failed: ${errText}`);
              const failedLogIds = activeLogs.slice(i, i + CHUNK_SIZE).map(a => a.log._id);
              await MessageLogModel.updateMany(
                { _id: { $in: failedLogIds } },
                { $set: { status: "failed", error: errText } }
              );
            } else {
              const successLogIds = activeLogs.slice(i, i + CHUNK_SIZE).map(a => a.log._id);
              await MessageLogModel.updateMany(
                { _id: { $in: successLogIds } },
                { $set: { status: "sent" } }
              );
            }
          }
        }
      } else if (mode === "narrowcast") {
        const res = await fetch("https://api.line.me/v2/bot/message/narrowcast", {
          method: "POST",
          headers,
          body: JSON.stringify({ messages: [baseMessage] })
        });
        
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`LINE Narrowcast API Error: ${errText}`);
        }
        
        await MessageLogModel.updateMany(
          { campaignId },
          { $set: { status: "sent" } }
        );
      }

      await CampaignModel.findByIdAndUpdate(campaignId, { status: "completed" });
      logger.info(`LINE Campaign ${campaignId} completed successfully.`);

    } catch (error: any) {
      logger.error(`LINE Campaign ${campaignId} failed: ${error.message}`);
      await CampaignModel.findByIdAndUpdate(campaignId, { status: "failed" });
      await MessageLogModel.updateMany(
        { campaignId, status: "pending" },
        { $set: { status: "failed", error: error.message } }
      );
    }
  },
  {
    connection: {
      host: env.COMPOSER_REDIS_HOST,
      port: env.COMPOSER_REDIS_PORT,
    },
  }
);
