const RECIPIENTS = [
  "sam3ams@gmail.com",
  "tlafont49@gmail.com",
  "oeuvrecatholiquefrance@gmail.com"
];

const WEBHOOK_SECRET = "whsec_7fK9mP2xQ8vL4zT1nH6cR3yW0aD5sGqE";

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");

    if (payload.secret !== WEBHOOK_SECRET) {
      return json({ ok: false, error: "Unauthorized" });
    }

    if (payload.registration) return sendRegistrationNotification(payload.registration);
    if (payload.welcomeRegistration) return sendWelcomeRegistrationEmail(payload.welcomeRegistration);
    if (payload.campaign) return sendCampaignEmail(payload.campaign);

    return json({ ok: false, error: "Unsupported payload" });
  } catch (error) {
    return json({ ok: false, error: String(error) });
  }
}

function sendRegistrationNotification(registration) {
  const fullName = [registration.prenom, registration.nom].filter(Boolean).join(" ") || "Non renseigné";

  if (!registration.email) return json({ ok: false, error: "Missing registration email" });
  if (MailApp.getRemainingDailyQuota() < RECIPIENTS.length) return json({ ok: false, error: "Daily Gmail quota reached" });

  MailApp.sendEmail({
    to: RECIPIENTS.join(","),
    subject: "Nouvelle inscription sur Institut Irénée",
    body: [
      "Une nouvelle inscription vient d'être effectuée.",
      "",
      `Nom : ${fullName}`,
      `Email : ${registration.email}`,
      `Date : ${registration.created_at || new Date().toISOString()}`
    ].join("\n"),
    name: "Institut Irénée"
  });

  return json({ ok: true });
}

function sendWelcomeRegistrationEmail(registration) {
  var firstName = registration.prenom || registration.firstName || "";
  var lastName = registration.nom || registration.lastName || "";
  var fullName = [firstName, lastName].filter(Boolean).join(" ") || "cher étudiant";
  var email = registration.email;

  if (!email) {
    return json({ ok: false, error: "Missing registration email" });
  }

  if (MailApp.getRemainingDailyQuota() < 1) {
    return json({ ok: false, error: "Daily Gmail quota reached" });
  }

  var logoUrl = "https://irenee-institut.org/_next/image?url=%2Fimages%2Flogo_without_text.png&w=96&q=75";
  var dashboardUrl = registration.dashboardUrl || "https://irenee-institut.org";
  var programUrl = registration.programUrl || "https://irenee-institut.org/formations";
  var contactEmail = registration.contactEmail || "contact@irenee-institut.org";

  var subject = "Bienvenue à l’Institut Saint Irénée";

  var textBody = [
    "Bonjour " + fullName + ",",
    "",
    "Bienvenue à l’Institut d’Apologétique Saint Irénée.",
    "",
    "Votre inscription a bien été prise en compte.",
    "",
    "Vous rejoignez un parcours de formation conçu pour approfondir la foi catholique et apprendre à la défendre avec rigueur, clarté et bienveillance.",
    "",
    "Accéder au site :",
    dashboardUrl,
    "",
    "Découvrir le programme :",
    programUrl,
    "",
    "En cas de question, vous pouvez nous contacter à cette adresse : " + contactEmail,
    "",
    "Que cette formation vous aide à rendre compte de la crédibilité de la foi catholique.",
    "",
    "Institut d’Apologétique Saint Irénée"
  ].join("\n");

  var htmlBody = `
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#06111c;font-family:Arial,Helvetica,sans-serif;color:#f7f1df;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#06111c;margin:0;padding:32px 0;">
      <tr>
        <td align="center" style="padding:0 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#081724;border:1px solid #c8a24a;border-radius:14px;overflow:hidden;">
            
            <tr>
              <td align="center" style="padding:26px 32px 8px 32px;background:#07121e;">
                <img src="${logoUrl}" alt="Institut Saint Irénée" width="96" height="96" style="display:block;width:96px;height:96px;margin:0 auto 12px auto;border:0;outline:none;text-decoration:none;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:bold;color:#ffffff;line-height:1.2;">
                  Institut Saint Irénée
                </div>
                <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#d9b85f;margin-top:6px;">
                  Institut d’Apologétique
                </div>
              </td>
            </tr>

            <tr>
              <td style="padding:22px 32px 24px 32px;background:linear-gradient(135deg,#07121e 0%,#0c2232 55%,#07121e 100%);border-top:1px solid rgba(200,162,74,0.45);border-bottom:1px solid #c8a24a;">
                <div style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#d9b85f;margin-bottom:10px;">
                  Inscription confirmée
                </div>
                <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.08;color:#ffffff;">
                  Bienvenue à l’Institut<br>
                  <span style="color:#f1d27a;">Saint Irénée</span>
                </h1>
                <p style="margin:14px 0 0 0;font-size:16px;line-height:1.6;color:#f7f1df;">
                  Rendre compte de la crédibilité de la foi catholique.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:30px 32px 10px 32px;">
                <p style="margin:0 0 18px 0;font-size:16px;line-height:1.7;color:#f7f1df;">
                  Bonjour <strong style="color:#f1d27a;">${escapeHtml_(fullName)}</strong>,
                </p>

                <p style="margin:0 0 18px 0;font-size:16px;line-height:1.7;color:#f7f1df;">
                  Votre inscription à l’Institut d’Apologétique Saint Irénée a bien été prise en compte.
                </p>

                <p style="margin:0 0 22px 0;font-size:16px;line-height:1.7;color:#f7f1df;">
                  Vous rejoignez un parcours de formation conçu pour approfondir votre foi catholique et apprendre à la défendre avec rigueur, clarté et bienveillance.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:24px 0;background:#0b1d2c;border:1px solid rgba(200,162,74,0.55);border-radius:12px;">
                  <tr>
                    <td style="padding:20px 22px;">
                      <div style="font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:bold;color:#f1d27a;margin-bottom:10px;">
                        Prochaines étapes
                      </div>
                      <p style="margin:0;font-size:15px;line-height:1.7;color:#f7f1df;">
                        Vous pouvez dès maintenant consulter les formations, suivre les informations publiées par l’Institut et préparer votre parcours étudiant.
                      </p>
                    </td>
                  </tr>
                </table>

                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0 12px 0;">
                  <tr>
                    <td style="border-radius:6px;background:#9d1f16;border:1px solid #d0a74f;">
                      <a href="${escapeHtml_(dashboardUrl)}" style="display:inline-block;padding:14px 22px;font-size:14px;font-weight:bold;letter-spacing:.4px;text-transform:uppercase;color:#ffffff;text-decoration:none;">
                        Accéder au site
                      </a>
                    </td>
                    <td style="width:12px;"></td>
                    <td style="border-radius:6px;background:#081724;border:1px solid #d0a74f;">
                      <a href="${escapeHtml_(programUrl)}" style="display:inline-block;padding:14px 22px;font-size:14px;font-weight:bold;letter-spacing:.4px;text-transform:uppercase;color:#f7f1df;text-decoration:none;">
                        Voir le programme
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:24px 0 0 0;font-size:15px;line-height:1.7;color:#d8d0bd;">
                  En cas de question, vous pouvez nous écrire à
                  <a href="mailto:${escapeHtml_(contactEmail)}" style="color:#f1d27a;text-decoration:none;">${escapeHtml_(contactEmail)}</a>.
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:22px 32px 30px 32px;">
                <div style="height:1px;background:linear-gradient(90deg,transparent,#c8a24a,transparent);margin-bottom:20px;"></div>
                <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.6;color:#ffffff;">
                  Que cette formation vous aide à rendre compte de la foi avec intelligence, charité et courage.
                </p>
                <p style="margin:18px 0 0 0;font-size:14px;line-height:1.6;color:#d8d0bd;">
                  Institut d’Apologétique Saint Irénée
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: textBody,
    htmlBody: htmlBody,
    name: "Institut d’Apologétique Saint Irénée"
  });

  return json({ ok: true });
}

function sendCampaignEmail(campaign) {
  if (!campaign.to || !campaign.subject || !campaign.body) return json({ ok: false, error: "Invalid campaign email" });
  if (MailApp.getRemainingDailyQuota() < 1) return json({ ok: false, error: "Daily Gmail quota reached" });

  MailApp.sendEmail({
    to: campaign.to,
    subject: campaign.subject,
    body: campaign.body,
    htmlBody: campaign.htmlBody || undefined,
    name: "Institut Irénée"
  });

  return json({ ok: true });
}

function json(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function escapeHtml_(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Add this worker to the existing Institut Saint Irenee Apps Script project.
 * It reuses the WEBHOOK_SECRET already declared by that project.
 * Create a time-based trigger for sendQueuedLearningDocuments after deployment.
 */
const LEARNING_DOCUMENTS_API_URL = "https://irenee-institut.org/api/automation/learning-documents";

function sendQueuedLearningDocuments() {
  var queueResponse = UrlFetchApp.fetch(LEARNING_DOCUMENTS_API_URL, {
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    muteHttpExceptions: true
  });
  var queue = JSON.parse(queueResponse.getContentText() || "{}");
  if (queueResponse.getResponseCode() !== 200 || queue.ok !== true) {
    throw new Error(queue.error || "Unable to load the Supabase-backed mail queue.");
  }

  (queue.jobs || []).forEach(function (job) {
    try {
      var attachment = Utilities.newBlob(
        Utilities.base64Decode(job.attachmentBase64),
        job.attachmentMimeType,
        job.filename
      );
      GmailApp.sendEmail(job.to, job.subject, "Votre document est joint à cet email.", {
        attachments: [attachment],
        htmlBody: job.htmlBody,
        name: "Institut d'apologétique saint Irénée"
      });
      acknowledgeLearningDocument(job.documentId, true, "");
    } catch (error) {
      acknowledgeLearningDocument(job.documentId, false, String(error));
    }
  });
}

function acknowledgeLearningDocument(documentId, ok, error) {
  UrlFetchApp.fetch(LEARNING_DOCUMENTS_API_URL, {
    contentType: "application/json",
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    method: "post",
    muteHttpExceptions: true,
    payload: JSON.stringify({ documentId: documentId, error: error, ok: ok })
  });
}

/**
 * Add this worker to the existing Institut Saint Irenee Apps Script project.
 * It reuses the WEBHOOK_SECRET already declared by that project.
 * Create a time-based trigger for sendQueuedLearningDocumentsV2 after deployment.
 */
const LEARNING_DOCUMENTS_API_URL_V2 = "https://irenee-institut.org/api/automation/learning-documents";
const LEARNING_DOCUMENTS_MAX_ATTACHMENTS_PER_EMAIL_V2 = 20;

function sendQueuedLearningDocumentsV2() {
  var queueResponse = UrlFetchApp.fetch(LEARNING_DOCUMENTS_API_URL_V2, {
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    muteHttpExceptions: true
  });
  var queue = JSON.parse(queueResponse.getContentText() || "{}");
  if (queueResponse.getResponseCode() !== 200 || queue.ok !== true) {
    throw new Error(queue.error || "Unable to load the Supabase-backed mail queue.");
  }

  var jobsByRecipient = {};
  (queue.jobs || []).forEach(function (job) {
    jobsByRecipient[job.to] = jobsByRecipient[job.to] || [];
    jobsByRecipient[job.to].push(job);
  });

  Object.keys(jobsByRecipient).forEach(function (recipient) {
    var recipientJobs = jobsByRecipient[recipient];
    for (var index = 0; index < recipientJobs.length; index += LEARNING_DOCUMENTS_MAX_ATTACHMENTS_PER_EMAIL_V2) {
      sendLearningDocumentBatchV2(recipient, recipientJobs.slice(index, index + LEARNING_DOCUMENTS_MAX_ATTACHMENTS_PER_EMAIL_V2));
    }
  });
}

function sendLearningDocumentBatchV2(recipient, jobs) {
  try {
    var attachments = jobs.map(function (job) {
      return Utilities.newBlob(
        Utilities.base64Decode(job.attachmentBase64),
        job.attachmentMimeType,
        job.filename
      );
    });
    var certificateIncluded = jobs.some(function (job) {
      return job.filename.indexOf("certificat-apologetique-") === 0;
    });
    var subject = jobs.length === 1
      ? jobs[0].subject
      : certificateIncluded
        ? "Vos parchemins et votre certificat nominatif d'apologétique"
        : "Vos parchemins de connaissance";
    var htmlBody = jobs.length === 1
      ? jobs[0].htmlBody
      : "<p>Bonjour,</p><p>Vous trouverez en pièces jointes vos " + jobs.length + " documents pédagogiques délivrés par l'Institut d'apologétique saint Irénée.</p><p>Vous pouvez également les retrouver dans votre espace étudiant.</p>";

    GmailApp.sendEmail(recipient, subject, "Vos documents sont joints à cet email.", {
      attachments: attachments,
      htmlBody: htmlBody,
      name: "Institut d'apologétique saint Irénée"
    });
    jobs.forEach(function (job) {
      acknowledgeLearningDocumentV2(job.documentId, true, "");
    });
  } catch (error) {
    jobs.forEach(function (job) {
      acknowledgeLearningDocumentV2(job.documentId, false, String(error));
    });
  }
}

function acknowledgeLearningDocumentV2(documentId, ok, error) {
  UrlFetchApp.fetch(LEARNING_DOCUMENTS_API_URL_V2, {
    contentType: "application/json",
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    method: "post",
    muteHttpExceptions: true,
    payload: JSON.stringify({ documentId: documentId, error: error, ok: ok })
  });
}

// Annual pass email worker. Added by Codex.
const ANNUAL_PASS_EMAILS_API_URL = "https://irenee-institut.org/api/automation/annual-pass-emails";
const ANNUAL_PASS_REMINDERS_API_URL = "https://irenee-institut.org/api/automation/annual-pass-reminders";

function sendInstitutQueuedEmails() {
  sendQueuedLearningDocumentsV2();
  sendQueuedAnnualPassEmails();
  sendQueuedAnnualPassReminderEmails();
}

function sendQueuedAnnualPassEmails() {
  sendAnnualPassEmailQueue_(ANNUAL_PASS_EMAILS_API_URL);
}

function sendAnnualPassEmailsForLaurentRouh() {
  sendAnnualPassEmailQueue_(ANNUAL_PASS_EMAILS_API_URL + "?email=" + encodeURIComponent("laurent.rh@hotmail.fr"));
}

function sendAnnualPassEmailQueue_(url) {
  var queueResponse = UrlFetchApp.fetch(url, {
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    muteHttpExceptions: true
  });
  var queue = JSON.parse(queueResponse.getContentText() || "{}");
  if (queueResponse.getResponseCode() !== 200 || queue.ok !== true) {
    throw new Error(queue.error || "Unable to load the annual pass mail queue.");
  }

  (queue.jobs || []).forEach(function (job) {
    sendAnnualPassEmailJob_(job);
  });
}

function sendAnnualPassEmailJob_(job) {
  try {
    var sent = GmailApp.sendEmail(job.to, job.subject, job.textBody || job.subject, {
      htmlBody: job.htmlBody,
      name: "Institut d'apologetique saint Irenee"
    });
    acknowledgeAnnualPassEmail_(job, true, "", sent && sent.getId ? sent.getId() : "");
  } catch (error) {
    acknowledgeAnnualPassEmail_(job, false, String(error), "");
  }
}

function acknowledgeAnnualPassEmail_(job, ok, error, providerId) {
  UrlFetchApp.fetch(ANNUAL_PASS_EMAILS_API_URL, {
    contentType: "application/json",
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    method: "post",
    muteHttpExceptions: true,
    payload: JSON.stringify({
      audience: job.audience,
      error: error,
      jobId: job.jobId,
      ok: ok,
      passId: job.passId,
      providerId: providerId,
      to: job.to
    })
  });
}

function sendQueuedAnnualPassReminderEmails() {
  sendAnnualPassReminderQueue_(ANNUAL_PASS_REMINDERS_API_URL);
}

function sendAnnualPassReminderEmailsFor(email) {
  sendAnnualPassReminderQueue_(ANNUAL_PASS_REMINDERS_API_URL + "?email=" + encodeURIComponent(email));
}

function sendAnnualPassReminderQueue_(url) {
  var queueResponse = UrlFetchApp.fetch(url, {
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    muteHttpExceptions: true
  });
  var queue = JSON.parse(queueResponse.getContentText() || "{}");
  if (queueResponse.getResponseCode() !== 200 || queue.ok !== true) {
    throw new Error(queue.error || "Unable to load the annual pass reminder queue.");
  }

  (queue.jobs || []).forEach(function (job) {
    sendAnnualPassReminderJob_(job);
  });
}

function sendAnnualPassReminderJob_(job) {
  try {
    var sent = GmailApp.sendEmail(job.to, job.subject, job.textBody || job.subject, {
      htmlBody: job.htmlBody,
      name: "Institut d'apologétique saint Irénée"
    });
    acknowledgeAnnualPassReminder_(job, true, "", sent && sent.getId ? sent.getId() : "");
  } catch (error) {
    acknowledgeAnnualPassReminder_(job, false, String(error), "");
  }
}

function acknowledgeAnnualPassReminder_(job, ok, error, providerId) {
  UrlFetchApp.fetch(ANNUAL_PASS_REMINDERS_API_URL, {
    contentType: "application/json",
    headers: { Authorization: "Bearer " + WEBHOOK_SECRET },
    method: "post",
    muteHttpExceptions: true,
    payload: JSON.stringify({
      campaignKey: job.campaignKey,
      error: error,
      jobId: job.jobId,
      ok: ok,
      profileId: job.profileId,
      providerId: providerId,
      to: job.to
    })
  });
}

function installInstitutEmailTrigger() {
  var handler = "sendInstitutQueuedEmails";
  var exists = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction && trigger.getHandlerFunction() === handler;
  });

  if (!exists) {
    ScriptApp.newTrigger(handler).timeBased().everyMinutes(10).create();
  }
}

function installAnnualPassEmailTrigger() {
  var handler = "sendQueuedAnnualPassEmails";
  var exists = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction && trigger.getHandlerFunction() === handler;
  });

  if (!exists) {
    ScriptApp.newTrigger(handler).timeBased().everyMinutes(10).create();
  }
}
