import { Queue } from "bullmq";
import { env } from "@/common/utils/env-config";

export const standaloneCampaignQueue = new Queue("standaloneCampaignQueue", {
  connection: {
    host: env.CONVOX_REDIS_HOST || "localhost",
    port: env.CONVOX_REDIS_PORT ? parseInt(env.CONVOX_REDIS_PORT.toString()) : 6379,
  },
});
