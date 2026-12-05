# Apps Scripts

Each folder here is one Apps Script project at https://script.google.com, owned by pickleballcookislands@gmail.com.
The files here are the source of truth. To change a script, edit it here, paste it into the project, and redeploy
(see each folder's README).

| Folder | Apps Script project | Files in the project | What it does |
|---|---|---|---|
| [`pci-events-feed/`](pci-events-feed/README.md) | **PCI Events Feed** | `Code.gs` = [`events-feed.gs`](pci-events-feed/events-feed.gs) | Reads the club's Google Calendar and gives the website its events |
| [`pci-week-ahead-emails/`](pci-week-ahead-emails/README.md) | **PCI Week Ahead Emails** | `Code.gs` = [`weekly-email.gs`](pci-week-ahead-emails/weekly-email.gs), plus [`change-alerts.gs`](pci-week-ahead-emails/change-alerts.gs) | The Sunday week ahead email, subscriber sign-up, and emails when this week's schedule changes |
| [`pci-forms/`](pci-forms/README.md) | **PCI Forms** | `Code.gs` = [`gear-swap-form.gs`](pci-forms/gear-swap-form.gs), `GearSwapAdmin.gs` = [`gear-swap-admin.gs`](pci-forms/gear-swap-admin.gs) | Gear Swap: the listing form, approval emails and the website's listings feed |

[`pci-events-feed/test-events.ics`](pci-events-feed/test-events.ics) is a set of test events to import into a test calendar.
