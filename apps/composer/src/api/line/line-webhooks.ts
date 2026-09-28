import express, { type Request, type Response, type Router } from "express";
import { logger } from "@/server";
import { ContactModel } from "../../models/Contact.js";
import { MessageLogModel } from "../../models/MessageLog.js";

export const lineWebhooksRouter: Router = express.Router();

lineWebhooksRouter.post("/webhook", async (req: Request, res: Response) => {
  const events = req.body.events;
  if (!events || !Array.isArray(events)) {
    return res.status(200).send("OK");
  }

  for (const event of events) {
    const userId = event.source?.userId;
    if (!userId) continue;

    // Handle Messages (Opt-out)
    if (event.type === "message" && event.message?.type === "text") {
      const text = event.message.text.trim().toLowerCase();
      if (text === "stop" || text === "unsubscribe" || text === "opt-out") {
        await ContactModel.updateMany(
          { lineId: userId },
          { $set: { isOptedOut: true } }
        );
        logger.info(`LINE User ${userId} opted out.`);
      }
    }

    // Handle Delivery/Read receipts if you enabled delivery receipts in LINE console
    if (event.type === "delivery") {
      await MessageLogModel.updateMany(
        { contact: userId, status: "sent" },
        { $set: { status: "delivered" } }
      );
    }
  }

  res.status(200).send("OK");
});
