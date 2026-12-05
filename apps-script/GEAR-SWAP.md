# Gear Swap

Members list gear with a Google Form. The committee gets an email for each new listing and approves it with one
button. Approved listings show on the website's Gear Swap page for 30 days, or until they're marked as sold.

| Piece | Where |
|---|---|
| Listing form | https://forms.gle/Eq2Bvfb26d1yoV5G7 (`GEAR_FORM_URL` in `preview.html`) |
| Listings sheet | "PCI Gear Swap Listings" in the club Google Drive. Columns from the form, plus **Approved**, **Sold** and a hidden **Token** |
| [`gear-swap-form.gs`](gear-swap-form.gs) | Made the form and sheet. Already run; kept as a record |
| [`gear-swap-admin.gs`](gear-swap-admin.gs) | The "GearSwapAdmin" file in the **PCI Forms** Apps Script project: approval and weekly emails, the website's listings feed, and the approve / sold actions |
| [`../gear.html`](../gear.html) | The page the email buttons open, with the Confirm button |

All of it belongs to pickleballcookislands@gmail.com.

## How it works

1. Someone fills in the form. The sheet gets a new row, and `NOTIFY` gets an email with the details, a photo link
   and an **Approve listing** button.
2. The button opens `gear.html` on the website, which shows the item and a **Confirm** button. Nothing changes until
   Confirm is pressed, so email security scanners that open links automatically can't approve anything.
3. Confirming ticks **Approved** and lets anyone with the link view that listing's photos, so the website can show
   them. No other files in Drive change.
4. The website's Gear Swap page loads the live listings from the script (`?a=listings`): approved, not sold, and
   listed in the last 30 days. It shows within a few minutes.
5. Every Sunday at 6pm, `NOTIFY` gets a list of live listings, each with a **Mark as sold** button (same Confirm page).

You can also tick **Approved** or **Sold** in the sheet by hand. Changes show on the website within 5 minutes.
Sellers who want a listing taken down message PCI on Facebook (the form says so), and a committee member ticks **Sold**.

**What's public:** the listings feed holds only what sellers agreed to show publicly: first name, the item, price,
description, photo, date, and only the contact details for the ways they chose to be contacted. It never includes the
Token column. Anyone holding a token can approve or sell that listing, so tokens are only ever in the committee's emails.

## Updating the script (one time, after this change)

1. Sign in to Google as pickleballcookislands@gmail.com and open the **PCI Forms** project at
   https://script.google.com.
2. **Check the other files in the project.** If any of them uses `HtmlService` (search the project for it), tell the
   web team first: see "Never add an HtmlService page" below.
3. Open the **GearSwapAdmin** file, replace everything in it with [`gear-swap-admin.gs`](gear-swap-admin.gs), and Save.
4. Choose **setupGearSwapAdmin** and click **Run**. Google asks for permission again, because the script now
   shares listing photos in Drive. Allow it. This also re-creates the email triggers.
5. **Deploy › Manage deployments**, click the pencil on the existing web app, set **Version: New version**, and click
   **Deploy**. The web app URL stays the same. Copy it (it ends in `/exec`).
6. In this repository, set the URL in two places:
   - `preview.html`: `GEAR_FEED_URL = '<the /exec URL>?a=listings'`
   - `gear.html`: `GEAR_ADMIN_URL = '<the /exec URL>'`

   Commit and push.
7. Update the live form's wording by hand in Google Forms (Edit). It still says "the PCI app":
   - **Form description:** "…then it appears on the Gear Swap page of the PCI website (usually within a day)…"
   - **Settings › Presentation › Confirmation message:** "…will appear on the PCI website once the committee approves it…"
   - **"How buyers can reach you" section:** "…shown publicly on your listing on the PCI website."
   - **Agreement:** "I agree my first name, listing, photo and contact details can be shown publicly on the PCI website…"

Approve buttons in emails sent before this change open the script directly. It now replies with plain text
pointing to the same link on `gear.html`, so they still work in two taps.

## Testing

In the PCI Forms project:

- **testListingsFeed** logs the listings exactly as the website gets them. Check there's no `Token` in it.
- Open `<the /exec URL>?a=listings` in a browser. It should show the same listings (it can be up to 5 minutes behind).
- Submit a test listing with the form. The approval email should arrive within a minute. Press **Approve listing**,
  check the page shows the item, press **Confirm**, then open the website's Gear Swap page: the listing and its photo
  should be there within a few minutes. Tick **Sold** on the test row afterwards to take it down.
- **sendTestEmail** re-sends the approval email for the last row in the sheet.

To try the website against a different feed while running it locally, open
`http://localhost:8000/preview.html?gear=<feed URL>#gear` (this only works on localhost).

## Never add an HtmlService page

Any HtmlService page in an Apps Script project lets visitors call every function whose name doesn't end in `_`
(`setupGearSwapAdmin`, `createGearSwapForm`, `weeklyGearDigest` and so on) from their browser with
`google.script.run`. The web app only answers with JSON (`doPost`, the listings feed) or plain text (`doGet`).
That's why the Confirm page lives on the website (`gear.html`) instead of in the script.
