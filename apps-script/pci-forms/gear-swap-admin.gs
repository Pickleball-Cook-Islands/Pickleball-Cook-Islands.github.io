/**
 * Pickleball Cook Islands: Gear Swap admin.
 *
 * Lives in the "PCI Forms" Apps Script project (file name: GearSwapAdmin), owned by
 * pickleballcookislands@gmail.com. Setup and testing: apps-script/pci-forms/README.md.
 *
 * - Every new listing: an email to NOTIFY with the details, photo link and an
 *   "Approve listing" button.
 * - Every Sunday evening: an email of everything that's live, each with a "Mark as sold" button.
 * - The buttons open gear.html on the website, which shows the item and a Confirm button. Nothing
 *   changes until someone presses it (doPost), so email security scanners that open links
 *   automatically can't approve or sell anything.
 * - The website's Gear Swap page reads the live listings from this web app (?a=listings):
 *   approved, not sold, and listed in the last 30 days. Approving shares that listing's photos
 *   as "anyone with the link can view" so the website can show them; nothing else in Drive changes.
 *
 * The web app is public (Execute as: Me, Who has access: Anyone). Anyone can read the listings
 * feed, which only holds what sellers agreed to show publicly. Approving or marking as sold needs
 * the listing's secret token, which is only ever in the admin emails (never in the feed).
 *
 * Never add an HtmlService page to this project (or any other file in it). Any HtmlService page
 * lets visitors call every function whose name doesn't end in _ (setupGearSwapAdmin,
 * createGearSwapForm and so on) from their browser with google.script.run. The web app only
 * answers with JSON or plain text.
 */

var GEAR_SHEET_ID = '12fCJZqlnd8ao5NOermNNHgA9jvQktRD69ai6HMI7ag4';
var NOTIFY = 'pickleballcookislands@gmail.com';          // add more separated by commas
var TZ = 'Pacific/Rarotonga';
var SITE_GEAR_URL = 'https://pickleballcookislands.com/preview.html#gear'; // drop preview.html when the site goes live
var GEAR_PAGE_URL = 'https://pickleballcookislands.com/gear.html'; // the approve / sold confirm page
var LIVE_DAYS = 30;          // listings show on the website for this many days
var FEED_CACHE_SECONDS = 300; // the feed is rebuilt at most every 5 minutes (approving clears it straight away)

// ---------- setup ----------

/** Run once (and again after redeploying if the emails stop): adds the admin columns and turns on the emails. */
function setupGearSwapAdmin() {
  var sh = gearSheet_();
  ['Approved', 'Sold', 'Token'].forEach(function (h) { col_(sh, h, true); });
  var last = Math.max(sh.getMaxRows() - 1, 1);
  sh.getRange(2, col_(sh, 'Approved'), last, 1).insertCheckboxes();
  sh.getRange(2, col_(sh, 'Sold'), last, 1).insertCheckboxes();
  sh.hideColumns(col_(sh, 'Token'));
  sh.setFrozenRows(1);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['onGearSubmit', 'weeklyGearDigest'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onGearSubmit').forSpreadsheet(GEAR_SHEET_ID).onFormSubmit().create();
  ScriptApp.newTrigger('weeklyGearDigest').timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(18).inTimezone(TZ).create();

  if (!ScriptApp.getService().getUrl()) {
    Logger.log('Deploy the web app first (see README.md), then run this again.');
  } else {
    Logger.log('All set. Approval emails go to ' + NOTIFY + '. Listings feed: ' + ScriptApp.getService().getUrl() + '?a=listings');
  }
}

// ---------- new listing ----------

function onGearSubmit(e) {
  var sh = gearSheet_();
  var row = e && e.range ? e.range.getRow() : sh.getLastRow();
  sendApprovalEmail_(sh, row);
}

function sendApprovalEmail_(sh, row) {
  var d = rowData_(sh, row);
  var token = d['Token'] || Utilities.getUuid();
  sh.getRange(row, col_(sh, 'Token')).setValue(token);
  var url = GEAR_PAGE_URL + '?a=approve&t=' + token;
  var price = priceText_(d);
  var photos = photoIds_(d['Photo of your item']);
  var html =
    '<div style="font-family:Arial,sans-serif;max-width:520px">' +
    '<div style="background:#061D01;color:#39FF14;padding:14px 18px;font-weight:bold;font-size:18px">PCI GEAR SWAP · NEW LISTING</div>' +
    '<div style="padding:16px 18px;border:1px solid #ddd">' +
    '<h2 style="margin:0 0 6px">' + esc_(d['What are you selling?']) + '</h2>' +
    '<p style="margin:0 0 10px;color:#555">' + esc_(d['Category']) + ' · ' + esc_(d['Condition']) + ' · <b>' + esc_(price) + '</b></p>' +
    '<p style="margin:0 0 10px">' + esc_(d['Description']) + '</p>' +
    '<p style="margin:0 0 10px;color:#555">From <b>' + esc_(d['Your first name']) + '</b> · ' + esc_(d['Best way to contact you']) +
    '<br>' + esc_(d['Phone / WhatsApp number']) + ' ' + esc_(d['Email']) + '</p>' +
    (photos.length ? '<p style="margin:0 0 16px"><a href="https://drive.google.com/open?id=' + encodeURIComponent(photos[0]) + '">View photo</a></p>' : '') +
    '<a href="' + url + '" style="display:inline-block;background:#39FF14;color:#061D01;font-weight:bold;font-size:18px;padding:14px 24px;border-radius:8px;text-decoration:none">✅ APPROVE LISTING</a>' +
    '<p style="margin:16px 0 0;color:#777;font-size:13px">The button opens a page on the website where you confirm. Not suitable? Just ignore this email and it won\'t be listed. ' +
    'Approved listings appear on the website within a few minutes and stay up for ' + LIVE_DAYS + ' days.</p>' +
    '</div></div>';
  MailApp.sendEmail({ to: NOTIFY, subject: 'Gear Swap: approve "' + d['What are you selling?'] + '"?', htmlBody: html });
}

// ---------- weekly digest ----------

function weeklyGearDigest() {
  var sh = gearSheet_();
  var rows = [];
  forEachRow_(sh, function (d, r) {
    if (!isLive_(d)) return;
    var token = d['Token'] || Utilities.getUuid();
    if (!d['Token']) sh.getRange(r, col_(sh, 'Token')).setValue(token);
    rows.push('<tr><td style="padding:10px;border-bottom:1px solid #eee"><b>' + esc_(d['What are you selling?']) + '</b><br>' +
      '<span style="color:#666">' + esc_(d['Your first name']) + ' · listed ' +
      Utilities.formatDate(new Date(d['Timestamp']), TZ, 'd MMM') + '</span></td>' +
      '<td style="padding:10px;border-bottom:1px solid #eee;text-align:right"><a href="' + GEAR_PAGE_URL + '?a=sold&t=' + token +
      '" style="background:#F2DA1A;color:#061D01;font-weight:bold;padding:8px 14px;border-radius:6px;text-decoration:none">Mark as sold</a></td></tr>');
  });
  if (!rows.length) return;
  var html = '<div style="font-family:Arial,sans-serif;max-width:560px">' +
    '<div style="background:#061D01;color:#39FF14;padding:14px 18px;font-weight:bold;font-size:18px">PCI GEAR SWAP · LIVE LISTINGS</div>' +
    '<p>These are live on the website: <a href="' + SITE_GEAR_URL + '">Gear Swap</a>. Tap <b>Mark as sold</b> on anything that\'s gone, ' +
    'confirm on the page that opens, and it comes down within a few minutes.</p>' +
    '<table style="width:100%;border-collapse:collapse">' + rows.join('') + '</table></div>';
  MailApp.sendEmail({ to: NOTIFY, subject: 'Gear Swap: ' + rows.length + ' live listing' + (rows.length > 1 ? 's' : ''), htmlBody: html });
}

// ---------- web app: listings feed + button pages ----------

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.a === 'listings') return listingsFeed_();
  // Buttons in emails sent before the move to gear.html open this script directly: point them there.
  var t = /^[0-9a-f-]{36}$/i.test(p.t || '') ? p.t : '';
  var msg = (p.a === 'approve' || p.a === 'sold') && t
    ? 'PCI Gear Swap: this link has moved. Open this address to ' + (p.a === 'approve' ? 'approve the listing' : 'mark it as sold') +
      ':\n\n' + GEAR_PAGE_URL + '?a=' + p.a + '&t=' + t
    : 'PCI Gear Swap: ' + SITE_GEAR_URL;
  return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT);
}

/**
 * Requests from gear.html on the website (a form-encoded POST):
 *   a=peek    what the link is for, so the page can show the item before anyone confirms
 *   a=approve / a=sold   the Confirm button
 * Every request needs the listing's secret token.
 */
function doPost(e) {
  var p = (e && e.parameter) || {};
  var a = ['peek', 'approve', 'sold'].indexOf(p.a) > -1 ? p.a : '';
  var t = /^[0-9a-f-]{36}$/i.test(p.t || '') ? p.t : '';
  var out;
  if (!a || !t) out = { ok: false, msg: "This link isn't complete. Try the button in the email again." };
  else {
    try { out = act_(a, t); }
    catch (err) { console.error('Gear doPost: ' + (err && err.stack || err)); out = { ok: false, msg: 'Something went wrong. Try again in a minute.' }; }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function act_(a, token) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var found = findByToken_(token);
    if (!found) return { ok: false, msg: "We couldn't find that listing. The link may be out of date." };
    var sh = found.sheet, r = found.row, d = found.data, item = str_(d['What are you selling?']);
    if (a === 'peek') {
      return { ok: true, item: item, detail: [str_(d['Category']), priceText_(d), 'from ' + str_(d['Your first name'])].join(' · '),
        approved: d['Approved'] === true, sold: d['Sold'] === true };
    }
    if (a === 'approve') {
      if (d['Approved'] !== true) sh.getRange(r, col_(sh, 'Approved')).setValue(true);
      sharePhotos_(d);
    } else {
      sh.getRange(r, col_(sh, 'Sold')).setValue(true);
    }
    CacheService.getScriptCache().remove('gear');
    return { ok: true, msg: a === 'approve'
      ? 'Approved: ' + item + '. It will be on the website within a few minutes, for ' + LIVE_DAYS + ' days.'
      : 'Marked as sold: ' + item + '. It will come off the website within a few minutes.' };
  } finally { lock.releaseLock(); }
}

/** The website's listings: public fields only, never the Token. Served from a 5-minute cache. */
function listingsFeed_() {
  var cache = CacheService.getScriptCache();
  var body = cache.get('gear');
  if (!body) {
    try {
      body = JSON.stringify({ updated: new Date().toISOString(), listings: buildListings_() });
      cache.put('gear', body, FEED_CACHE_SECONDS);
    } catch (err) {
      console.error('Gear feed: ' + (err && err.stack || err));
      body = JSON.stringify({ error: 'Gear Swap listings are unavailable right now.' });
      cache.put('gear', body, 60);
    }
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function buildListings_() {
  var out = [];
  forEachRow_(gearSheet_(), function (d) {
    if (!isLive_(d)) return;
    var contact = String(d['Best way to contact you'] || '').split(',').map(function (s) { return s.trim(); }).filter(String);
    var c = contact.join(' ');
    var photos = photoIds_(d['Photo of your item']);
    // A listing ticked "Approved" by hand in the sheet hasn't had its photo shared yet: do it now.
    if (photos.length) sharePhotos_(d);
    var item = {
      title: str_(d['What are you selling?']), cat: str_(d['Category']), cond: str_(d['Condition']),
      type: str_(d['Listing type']), price: priceNumber_(d), desc: str_(d['Description']),
      name: str_(d['Your first name']), contact: contact,
      date: Utilities.formatDate(new Date(d['Timestamp']), TZ, 'yyyy-MM-dd')
    };
    // Contact details only for the ways the seller asked to be contacted.
    if (/phone|whatsapp/i.test(c) && d['Phone / WhatsApp number']) item.phone = str_(d['Phone / WhatsApp number']);
    if (/email/i.test(c) && d['Email']) item.email = str_(d['Email']);
    if (photos.length) item.img = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(photos[0]) + '&sz=w800';
    out.push(item);
  });
  return out.reverse(); // newest first
}

/** Logs the listings feed exactly as the website gets it (skips the cache). */
function testListingsFeed() {
  Logger.log(JSON.stringify(buildListings_(), null, 2));
}

function sendTestEmail() {
  var sh = gearSheet_();
  if (sh.getLastRow() > 1) sendApprovalEmail_(sh, sh.getLastRow()); else Logger.log('Submit a test listing first.');
}

// ---------- helpers ----------

/** The form responses tab: the one with a "What are you selling?" column, wherever it is in the sheet (else the first tab). */
function gearSheet_() {
  var sheets = SpreadsheetApp.openById(GEAR_SHEET_ID).getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getLastColumn();
    if (n && sheets[i].getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); })
      .indexOf('What are you selling?') > -1) return sheets[i];
  }
  return sheets[0];
}

function isLive_(d) {
  var t = new Date(d['Timestamp']);
  return d['Approved'] === true && d['Sold'] !== true && !isNaN(t) && t >= new Date(Date.now() - LIVE_DAYS * 864e5);
}

function forEachRow_(sh, fn) {
  var lastRow = sh.getLastRow(), lastCol = sh.getLastColumn();
  if (lastRow < 2) return;
  var all = sh.getRange(1, 1, lastRow, lastCol).getValues();
  var heads = all[0].map(function (h) { return String(h).trim(); });
  for (var r = 1; r < all.length; r++) {
    var o = {};
    heads.forEach(function (h, i) { o[h] = all[r][i]; });
    fn(o, r + 1);
  }
}

/** The listing with this token (wherever it is now, even if the sheet was sorted), or null. */
function findByToken_(token) {
  if (!token) return null;
  var sh = gearSheet_(), hit = null;
  forEachRow_(sh, function (d, r) { if (!hit && String(d['Token']) === token) hit = { sheet: sh, row: r, data: d }; });
  return hit;
}

/** Drive file ids from the form's photo answer ("https://drive.google.com/open?id=…", comma-separated). */
function photoIds_(s) {
  return String(s || '').split(',').map(function (u) {
    var m = /[?&]id=([\w-]+)/.exec(u) || /\/d\/([\w-]+)/.exec(u);
    return m ? m[1] : '';
  }).filter(String);
}

/** Lets anyone with the link view this listing's photos (so the website can show them). Only touches these files. */
function sharePhotos_(d) {
  var props = PropertiesService.getScriptProperties();
  var done = JSON.parse(props.getProperty('GEAR_SHARED') || '{}'), changed = false;
  photoIds_(d['Photo of your item']).forEach(function (id) {
    if (done[id]) return;
    try {
      DriveApp.getFileById(id).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      done[id] = 1; changed = true;
    } catch (err) { console.error('Could not share photo ' + id + ': ' + err); }
  });
  if (changed) props.setProperty('GEAR_SHARED', JSON.stringify(done));
}

function priceText_(d) {
  if (/swap|free/i.test(d['Listing type'])) return d['Listing type'];
  return d['Price (NZD)'] ? '$' + d['Price (NZD)'] : '–';
}
function priceNumber_(d) {
  if (/swap|free/i.test(d['Listing type'])) return '';
  var n = String(d['Price (NZD)'] || '').replace(/[^\d.]/g, '');
  return n ? n : '';
}

function col_(sh, name, create) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var heads = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  var i = heads.indexOf(name);
  if (i > -1) return i + 1;
  if (!create) throw new Error('Missing column: ' + name);
  sh.getRange(1, lastCol + 1).setValue(name).setFontWeight('bold');
  return lastCol + 1;
}
function rowData_(sh, row) {
  var lastCol = sh.getLastColumn();
  var heads = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var vals = sh.getRange(row, 1, 1, lastCol).getValues()[0], o = {};
  heads.forEach(function (h, i) { o[String(h).trim()] = vals[i]; });
  return o;
}
function str_(s) { return String(s == null ? '' : s).trim().slice(0, 1000); }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
