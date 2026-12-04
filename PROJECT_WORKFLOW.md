# Convox CRM - Complete Project Workflow & Guide

Welcome! This document explains the complete workflow, features, and architecture of the **Convox CRM** project in clear, straightforward English. Reading this guide will give you a solid overview of how each module works and what is required to run and use the platform.

---

## Project Structure

This is a **Monorepo** project (both the frontend and backend live in the same repository).
It contains two main applications:

1. **`apps/frontend`**: The UI and dashboard, built with React and Vite. When you open the web application, this is the interface you interact with. It includes all core pages (Dashboard, Campaigns, History, Contacts, and Settings) and uses libraries such as PapaParse for reading CSV files.
2. **`apps/convox`**: The backend service (Node.js/Express). It handles core processing such as sending messages, making external API calls (OpenAI, Anthropic, Meta, etc.), and managing message queues (via RabbitMQ and Redis) so the system remains reliable under load.

---

## User Flow & Features

The standard workflow in the system follows these steps:

### Step 1: Workspaces (Spaces)
**Flow:** First, a user must create or select a **Space** (Workspace). Without an active Space, you cannot access the dashboard or other features.
- **Purpose:** Spaces isolate data. If you manage two different businesses or clients, you can create a separate Space for each.
- **How to use:** When you open the site, a modal appears prompting you to enter a "Space Name" and "Email" to create a Space.

### Step 2: Dashboard & Campaign Analytics
**Flow:** After selecting or creating a Space, you land on the Dashboard. To view detailed reports for any campaign, you can open its **Analytics** page.
- **Purpose:** The Dashboard displays overall live metrics (Total Sent, Failed, Success Rate). The **Campaign Analytics** page provides a deep-dive report for a specific campaign (such as which numbers received the message and where deliveries failed).

### Step 3: Campaign Creation
**Flow:** On the **New Campaign** page, you can send or schedule bulk messages.
- **Purpose:** The interface is divided into two columns:
  - **Left Side (Settings):** Select the platform (WhatsApp, Instagram, Facebook, etc.), configure credentials, and compose your message. You can also upload a CSV file containing recipient numbers for bulk messaging.
  - **Right Side (Live Preview):** A live mobile device simulator that shows how your message will look on the target platform (such as WhatsApp or Instagram) as you type.

### Step 4: History & Reactivation
**Flow:** On the **History** page, you can review previously executed campaigns.
- **Purpose:** If you want to resend a past offer or announcement, you do not need to recreate the campaign from scratch. You can directly **Duplicate** or **Reactivate** it from History.

### Step 5: Contacts Management (Segments)
**Flow:** On the **Contacts** page, you can manage all your customer phone numbers and details in one place.
- **Purpose:** Instead of uploading CSV files repeatedly, you can save contacts here and organize them into **Segments** (groups). When creating a campaign, you can pick these saved segments directly from the Contact Selector.

### Step 6: Advanced Settings & Integrations
**Flow:** On the **Settings** page, you connect the system to external services.
- **Purpose:** Configure general settings (Timezone, Company info) and store your API keys and integration credentials.

---

## Platforms & Integrations (Step-by-Step Guide)

Below is the setup and usage flow for each supported messaging platform (WhatsApp, Facebook, Instagram, LINE, Email, SMS, and Voice):

### 1. WhatsApp (Bulk Messages)
- **Setup:** In the Meta Developer Portal, copy your WhatsApp Business Account **Access Token** and **Phone Number ID**, then enter them in **Settings > Meta Integrations**.
- **How to use:**
  1. Click **New Campaign** and select **WhatsApp** as the platform.
  2. Choose one of your Meta-approved WhatsApp templates.
  3. Upload a CSV file containing recipient mobile numbers (with country code, without the `+` sign). You can include extra columns (such as `Name` or `Offer Code`) to populate template variables.
  4. Click **Send** immediately or **Schedule** the campaign for a specific time.

### 2. Facebook (Messenger)
- **Setup:** Connect your Facebook Page in Meta Business Suite, create an app, and configure its Access Token in CRM Settings.
- **How to use:**
  1. Select **Facebook** when creating a campaign.
  2. Upload a CSV file containing user **PSIDs** (Page-Scoped IDs). *(Note: Under Facebook's 24-hour messaging window policy, bulk messages can generally only be sent to users who have previously messaged or interacted with your Page, unless you have an approved message tag.)*
  3. Compose your text, image, or button message and send it.

### 3. Instagram (DM - Direct Messages)
- **Setup:** Link your Instagram Professional account to a Facebook Page, generate the Access Token from the Meta dashboard, and save it in the CRM Settings.
- **How to use:**
  1. Select **Instagram** when creating a new campaign.
  2. Upload a CSV list of user **IGSIDs** (Instagram Scoped IDs).
  3. Write your promotion or update, verify how it looks in the right-side simulator, and click Send.

### 4. LINE (LINE Messaging API)
- **Setup:** Create a **Messaging API** channel in the LINE Developers Console. Copy the **Channel Access Token** and **Channel Secret** and save them in your system settings or `.env` file.
- **How to use:**
  1. Select **LINE** as the platform in the campaign dashboard.
  2. Upload a list of LINE **User IDs**.
  3. Design your text or rich media message and send it to your recipients.

### 5. Email (Bulk Mailer)
- **Setup:** Enter your SMTP details (SMTP Host, Port, Username, Password) in the `.env` file or the Settings panel (supports Gmail SMTP, Amazon SES, SendGrid, etc.).
- **How to use:**
  1. Select **Email** as the campaign platform.
  2. Upload a CSV file containing recipient email addresses (along with names or custom fields).
  3. Write the email **Subject** and **Body**. You can use CSV variable tags (for example, `Hello {{Name}}, here is your discount!`). Preview the email on the right side and send.

### 6. SMS (Text Messages)
- **Setup:** Create an account with an SMS gateway provider such as Twilio, MessageBird, or Fast2SMS, and configure its API key/token in the CRM.
- **How to use:**
  1. Select **SMS** when creating a campaign.
  2. Upload a CSV of phone numbers (with country codes).
  3. Type your text message *(keep in mind that a standard SMS has a 160-character limit; longer messages are split and billed as multiple SMS segments)*. Launch the campaign.

### 7. Voice (Voice Broadcasting / Automated Calls)
- **Setup:** Create an account with a Voice API provider such as Twilio or Vonage. Copy your API keys and **From Number**, and enter them in JSON format under **Provider Config** during campaign setup.
- **How to use:**
  1. Select **Voice** from the campaign options. You can launch calls immediately (**Now**) or schedule them for **Later**.
  2. Select your Voice Provider and provide its configuration JSON.
  3. Under **Broadcast Content**, choose between **Text-to-Speech** (enter text that the system reads aloud using a synthetic voice) or **Pre-recorded Audio** (provide a URL to an MP3/WAV file).
  4. Select your contacts (via a segment or manual list) and click **Launch Broadcast**. The system will automatically begin placing calls.

---

## Credentials Required

To run the system and send messages, you need to configure several keys and server details in `apps/convox/.env`:

1. **Meta (Facebook / Instagram / WhatsApp) Credentials:**
   - Access Tokens from the Meta Developer Portal so the system can send messages through authorized Meta APIs.
2. **AI APIs (OpenAI / Anthropic Claude):**
   - **Why they are used:** When running bulk CRM campaigns, teams frequently need to draft fresh promotional copy. AI powers **AI-Assisted Messaging** and automation features.
   - **Where they are used:**
     - **AI Message Generation (Copywriting):** Automatically generate campaign copy, promotional offers, or email subject lines (for WhatsApp, Email, Facebook, SMS).
     - **Auto-Responder / Chatbot:** Analyze incoming user replies on WhatsApp or Facebook and generate smart automated responses.
     - **Tone & Translation:** Refine message tone (e.g., more professional or casual) and translate messages into other languages.
   - **Keys:** `CONVOX_OPENAI_API_KEY` (for OpenAI/ChatGPT) and `CONVOX_ANTHROPIC_KEY` (for Anthropic Claude).
3. **Database & Queues (Background Processing):**
   - `CONVOX_REDIS_PORT` (default `6379`) and `CONVOX_REDIS_HOST`: Redis connection details used with BullMQ for message queuing.
   - `RABBITMQ_URL`: RabbitMQ connection URL for messaging queues and load management.
   - `STRAPI_URL` & `CONVOX_STRAPI_API_TOKEN`: Used to connect with the Strapi CMS.
4. **Email / SMTP Credentials:**
   - Used for sending emails and notifications: `CONVOX_SMTP_HOST`, `PORT`, `USER`, and `PASS`.
5. **Core System Variables:**
   - `CONVOX_PORT` (e.g., `3020`)
   - `CONVOX_HOST` (e.g., `localhost`)
   - `CONVOX_CORS_ORIGIN` (allows the frontend to access the backend API)

---

## How to Run Locally

1. **Install Dependencies:** Open a terminal in the project root folder and run:
   ```bash
   npm install
   ```

2. **Start the Backend:**
   - Navigate to the backend directory: `cd apps/convox`
   - Copy `.env.sample` to `.env` and fill in your credentials.
   - Run: `npm run dev`

3. **Start the Frontend:**
   - Open a new terminal tab.
   - Navigate to the frontend directory: `cd apps/frontend`
   - Run: `npm run dev`
   - Open `http://localhost:5173` in your browser to use the CRM.
