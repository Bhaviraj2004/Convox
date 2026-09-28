import express, { type Request, type Response, type Router } from "express";
import { campaignService } from "./campaign-service";

export const campaignRouter: Router = express.Router();

// Get all campaigns
campaignRouter.get("/", async (req: Request, res: Response) => {
  try {
    const campaigns = await campaignService.getAllCampaigns();
    res.json(campaigns);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch campaigns" });
  }
});

// Create and start a campaign
campaignRouter.post("/", async (req: Request, res: Response) => {
  const { name, platform, contacts, segmentId, metaToken, adminId } = req.body;
  
  if (!name || !platform) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  if (!contacts && !segmentId) {
    return res.status(400).json({ error: "Must provide either contacts or segmentId" });
  }

  if (["whatsapp", "facebook", "instagram"].includes(platform) && (!metaToken || !adminId)) {
    return res.status(400).json({ error: "Missing Meta credentials (metaToken, adminId)" });
  }
  
  try {
    const result = await campaignService.createCampaign(req.body);
    res.status(201).json({ success: true, ...result });
  } catch (error: any) {
    console.error(error);
    res.status(error.message === "Segment not found" ? 404 : 500).json({ error: error.message || "Failed to create campaign" });
  }
});

// Pause, Cancel, Resume, Retry Campaign
campaignRouter.put("/:id/status", async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const status = req.body.status as string;

  if (!["paused", "cancelled", "running", "retry"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  try {
    const result = await campaignService.updateStatus(id, status);
    res.json(result);
  } catch (error: any) {
    console.error("Status update error:", error);
    res.status(error.message === "Not found" ? 404 : 500).json({ error: error.message || "Failed to update campaign status" });
  }
});

// Get Campaign Analytics
campaignRouter.get("/:id/analytics", async (req: Request, res: Response) => {
  const id = req.params.id as string;

  try {
    const analytics = await campaignService.getAnalytics(id);
    res.json(analytics);
  } catch (error: any) {
    console.error("Analytics fetch error:", error);
    res.status(error.message === "Campaign not found" ? 404 : 500).json({ error: error.message || "Failed to fetch analytics" });
  }
});
