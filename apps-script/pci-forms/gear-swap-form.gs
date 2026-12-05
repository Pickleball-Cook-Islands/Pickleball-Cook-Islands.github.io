/**
 * Pickleball Cook Islands: Gear Swap listing form builder.
 *
 * Already run: the live form (https://forms.gle/Eq2Bvfb26d1yoV5G7) and the
 * "PCI Gear Swap Listings" sheet were made with this. It's kept here as a record
 * and to rebuild them if ever needed. Changing this file doesn't change the live
 * form: edit that in Google Forms (see apps-script/pci-forms/README.md).
 *
 * HOW TO USE (one time, on a computer):
 * 1. Sign in to Google as pickleballcookislands@gmail.com
 * 2. Go to https://script.google.com and click "New project"
 * 3. Paste this whole file in and click Save
 * 4. Choose "createGearSwapForm" and click Run, then approve permissions
 * 5. Open the form's edit link from the Execution log and add the photo
 *    question by hand (Google doesn't let scripts create it):
 *      - Click "+" (Add question) right after "Description"
 *      - Type: File upload  · Title: Photo of your item
 *      - Allow only: Image · Max files: 3 · Max size: 10 MB · Required: on
 * 6. Set up gear-swap-admin.gs (see README.md). Its setupGearSwapAdmin adds
 *    the Approved / Sold / Token columns. (addAdminColumns below is the older way.)
 */

var SHEET_NAME = 'PCI Gear Swap Listings';

function createGearSwapForm() {
  var form = FormApp.create('PCI Gear Swap – List an Item');
  form.setDescription(
    'Buy, sell and swap pickleball gear with the PCI community.\n\n' +
    'Fill this in to list a paddle, balls, shoes, bags or clothing, new or used. ' +
    'The PCI committee checks each listing, then it appears on the Gear Swap page of the PCI website ' +
    '(usually within a day). Listings stay up for 30 days.\n\n' +
    'Buyers contact you directly. PCI does not handle payments.'
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);
  form.setConfirmationMessage(
    'Thanks! Your listing will appear on the PCI website once the committee approves it, usually within a day.\n\n' +
    'Sold it or changed your mind? Message PCI on Facebook and we\'ll take it down.'
  );

  var emailRule = FormApp.createTextValidation()
    .setHelpText('Please enter a valid email address.')
    .requireTextIsEmail().build();

  form.addTextItem().setTitle('Your first name')
    .setHelpText('Shown on your listing.').setRequired(true);

  form.addTextItem().setTitle('What are you selling?')
    .setHelpText('A short title, e.g. "Joola Perseus 16mm paddle".').setRequired(true);

  form.addMultipleChoiceItem().setTitle('Category').setRequired(true)
    .setChoiceValues(['Paddle', 'Balls', 'Shoes', 'Bag', 'Clothing', 'Other']);

  form.addMultipleChoiceItem().setTitle('Condition').setRequired(true)
    .setChoiceValues(['New', 'Used – like new', 'Used – good', 'Used – well loved']);

  form.addMultipleChoiceItem().setTitle('Listing type').setRequired(true)
    .setChoiceValues(['For sale', 'Swap', 'Free to a good home']);

  form.addTextItem().setTitle('Price (NZD)')
    .setHelpText('Numbers only, e.g. 120. Leave blank for a swap or free item.');

  form.addParagraphTextItem().setTitle('Description')
    .setHelpText('Brand, model, size, how much use it\'s had, and anything a buyer should know.')
    .setRequired(true);

  // >>> Add the "Photo of your item" file upload question here by hand (step 5) <<<

  form.addPageBreakItem().setTitle('How buyers can reach you')
    .setHelpText('Your contact details will be shown publicly on your listing on the PCI website.');

  form.addCheckboxItem().setTitle('Best way to contact you').setRequired(true)
    .setChoiceValues(['WhatsApp', 'Phone call or text', 'Email']);

  form.addTextItem().setTitle('Phone / WhatsApp number')
    .setHelpText('Include the country code if it isn\'t a Cook Islands number, e.g. +64 21 123 4567.');

  form.addTextItem().setTitle('Email').setValidation(emailRule);

  form.addCheckboxItem().setTitle('Agreement').setRequired(true)
    .setChoiceValues(['I agree my first name, listing, photo and contact details can be shown publicly on the PCI website, and that PCI is not responsible for any sale or swap between members.']);

  var ss = SpreadsheetApp.create(SHEET_NAME);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('Edit the form (add the photo question here): ' + form.getEditUrl());
  Logger.log('Public form link: ' + form.getPublishedUrl());
  Logger.log('Short link:       ' + form.shortenFormUrl(form.getPublishedUrl()));
  Logger.log('Listings sheet:   ' + ss.getUrl());
}

/** Older way to add the committee columns. setupGearSwapAdmin in gear-swap-admin.gs does this now. */
function addAdminColumns() {
  var files = DriveApp.getFilesByName(SHEET_NAME);
  if (!files.hasNext()) { Logger.log('Could not find the sheet "' + SHEET_NAME + '".'); return; }
  var ss = SpreadsheetApp.open(files.next());
  var sh = ss.getSheets()[0];
  var lastCol = sh.getLastColumn();
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  ['Approved', 'Sold'].forEach(function (h) {
    if (headers.indexOf(h) === -1) {
      lastCol++;
      sh.getRange(1, lastCol).setValue(h).setFontWeight('bold');
      sh.getRange(2, lastCol, Math.max(sh.getMaxRows() - 1, 1), 1).insertCheckboxes();
    }
  });
  sh.setFrozenRows(1);
  Logger.log('Added Approved and Sold columns to ' + ss.getUrl());
}
