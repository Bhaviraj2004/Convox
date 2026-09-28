import express, { type Request, type Response, type Router } from "express";
import fetch from "node-fetch";
import { ContactService } from "./contact-service.js";
import { SegmentModel } from "../../models/Segment.js";
import { ContactModel } from "../../models/Contact.js";

export const contactsRouter: Router = express.Router();

// Get all segments with contact counts
contactsRouter.get("/segments", async (req: Request, res: Response) => {
  try {
    const segments = await SegmentModel.find().sort({ _id: -1 }).lean();
    
    const populated = await Promise.all(segments.map(async (seg: any) => {
      return {
        ...seg,
        id: seg._id.toString(),
        _count: { contacts: seg.contacts.length }
      };
    }));
    
    res.json(populated);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch segments" });
  }
});

// Fetch external URL (bypass CORS for Google Sheets/CSV)
contactsRouter.post("/fetch-url", async (req: Request, res: Response) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "Missing url" });

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);
    const text = await response.text();
    res.send(text);
  } catch (error: any) {
    console.error("Fetch URL error:", error);
    res.status(500).json({ error: "Failed to download from URL: " + error.message });
  }
});

// Create a new segment and bulk insert contacts
contactsRouter.post("/segments", async (req: Request, res: Response) => {
  const { name, contacts } = req.body; // contacts is an array of phone numbers
  
  if (!name || !contacts || !Array.isArray(contacts)) {
    return res.status(400).json({ error: "Missing name or contacts array" });
  }
  
  try {
    // 1. Ensure all contacts exist in DB using upsert logic
    const contactRecords = await ContactService.processBulkContacts(contacts);
    const contactIds = contactRecords.map(c => c._id);

    // 2. Create the segment
    const segment = await SegmentModel.create({
      name,
      contacts: contactIds
    });

    // 3. Connect segment to contacts
    await ContactModel.updateMany(
      { _id: { $in: contactIds } },
      { $addToSet: { segments: segment._id } }
    );

    res.status(201).json({ success: true, segment, added: contactRecords.length });
  } catch (error: any) {
    console.error("Segment creation error:", error);
    res.status(500).json({ error: "Failed to create segment: " + error.message });
  }
});

// Get contacts for a specific segment
contactsRouter.get("/segments/:id", async (req: Request, res: Response) => {
  try {
    const segment = await SegmentModel.findById(req.params.id).populate('contacts');
    if (!segment) return res.status(404).json({ error: "Segment not found" });
    res.json(segment.contacts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

// Delete segment
contactsRouter.delete("/segments/:id", async (req: Request, res: Response) => {
  try {
    await SegmentModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete segment" });
  }
});
