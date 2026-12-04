import { ContactModel } from "../../models/Contact.js";

export const ContactService = {
  async processBulkContacts(contacts: any[]) {
    const contactRecords = [];
    
    for (const c of contacts) {
      if (!c.phone && !c.email && !c.lineId) continue;
      
      const phone = c.phone ? c.phone.trim() : null;
      const email = c.email ? c.email.trim() : null;
      const lineId = c.lineId ? c.lineId.trim() : null;
      
      const orConditions: any[] = [];
      if (phone) orConditions.push({ phone });
      if (email) orConditions.push({ email });
      if (lineId) orConditions.push({ lineId });
      
      const existing = await ContactModel.findOne({ $or: orConditions });
      
      if (existing) {
        if (c.firstName) existing.firstName = c.firstName;
        if (c.lastName) existing.lastName = c.lastName;
        await existing.save();
        contactRecords.push(existing);
      } else {
        const contact = await ContactModel.create({
          phone, email, lineId, firstName: c.firstName, lastName: c.lastName
        });
        contactRecords.push(contact);
      }
    }
    return contactRecords;
  }
};
