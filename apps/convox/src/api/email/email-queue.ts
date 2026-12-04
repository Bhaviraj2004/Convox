import { Queue } from "bullmq";
import { env } from "@/common/utils/env-config";

const connection = {
  host: env.CONVOX_REDIS_HOST,
  port: env.CONVOX_REDIS_PORT,
};

export const emailCampaignQueue = new Queue("emailCampaignQueue", {
  connection,
});
