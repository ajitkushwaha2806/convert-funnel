# ⚡ Leadio CRM — WhatsApp Lead Capturer Chrome Extension

Capture restaurant leads, contact details, service requirements, and discussion notes directly from **WhatsApp Web** (`web.whatsapp.com`) into **Leadio CRM** with 1 click.

---

## 🚀 How to Install in Google Chrome

1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Turn ON **Developer mode** (toggle in the top-right corner).
3. Click the **"Load unpacked"** button in the top-left corner.
4. Select the `extension` folder located inside this project:
   ```
   /Users/ajitkushwaha3101/Desktop/convert-funnel/extension
   ```
5. The **Leadio CRM — WhatsApp Lead Capturer** extension will appear in your Chrome toolbar!

---

## 🎯 How to Use on WhatsApp Web

1. Open [web.whatsapp.com](https://web.whatsapp.com) and log into your WhatsApp account.
2. Click on any chat with a client or restaurant owner.
3. In the chat header toolbar (top-right of the conversation), you will see the **⚡ Add to Leadio** button.
   *(A floating quick-action button also appears on the bottom-right).*
4. Click **⚡ Add to Leadio**:
   - Automatically detects and pre-fills the **Restaurant / Contact Name**.
   - Extracts the **Phone Number** from the conversation.
   - Selects **City** (quick 1-click pills: Delhi NCR, Mumbai, Bangalore, Pune, etc.).
   - Pre-selects service tags based on conversation keywords (**FSSAI License**, **Swiggy Onboarding**, **Zomato Onboarding**, **Menu Setup**, **Growth & Ads**).
   - Auto-captures recent chat messages into the **Discussion Summary / Notes**.
5. Click **⚡ Save to Leadio CRM**:
   - The lead is saved directly to your MongoDB database via Leadio CRM's `/api/leads` API.
   - An instant toast notification confirms the lead was recorded, and the header button updates to `[✓ Saved in Leadio]`.

---

## ⚙️ Extension Settings & Status

- Click the Leadio extension icon in your Chrome toolbar to:
  - Check CRM server connectivity status (**🟢 Connected** / **🔴 Offline**).
  - Switch between ports (e.g. `http://localhost:3002` or `http://localhost:3000` or production URL).
  - Open the Leadio CRM Dashboard with 1 click.

