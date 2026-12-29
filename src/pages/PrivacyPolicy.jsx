import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';

const CONTACT_EMAIL = 'siddheshsangle13@gmail.com';
const LAST_UPDATED = '29 December 2026';

const SECTIONS = [
  {
    title: 'Information we handle',
    body: [
      'CrickTrack (“we,” “us,” or “our”) is operated by Siddhesh Manoj Sangle. Depending on how you use CrickTrack, we may handle:',
    ],
    list: [
      'Account information, such as your name, email address and app account identifier. CrickTrack does not ask you to give us your sign-in password; sign-in credentials are handled by the sign-in service.',
      'Cricket and app content that you or other users enter, such as player and team details, match scores, ball-by-ball records, tournaments, statistics, photos and profile information.',
      'Shared content, such as scorecards or tournament information that a user chooses to make available through a public or shareable link.',
      'Technical and usage information created when the service is used, such as device, browser, diagnostic and interaction information, where it is collected.',
    ],
    after: [
      'Some cricket records can identify a person, especially when they include names, photos or linked profiles. Please only enter information about another person where you have permission or another lawful basis to do so.',
    ],
  },
  {
    title: 'How we use information',
    body: ['We may use information to:'],
    list: [
      'provide and operate the scoring, statistics, tournaments, sharing and other CrickTrack features;',
      'save and display records and content that users create;',
      'respond to support requests and communicate about the service;',
      'maintain, protect, troubleshoot and improve CrickTrack; and',
      'meet legal obligations and protect the service, our users and other people.',
    ],
    after: [
      'We will use information for other purposes only where we explain them and have a lawful basis to do so where required.',
    ],
  },
  {
    title: 'Hosting and service providers',
    body: [
      'CrickTrack is hosted and run using the Base44 platform, which provides the app hosting, database, sign-in, file storage and related technical services. Base44 processes app data on our behalf to run the service, and other service providers may be used to support hosting, security, email and diagnostics.',
      'We may share information with these providers, and when disclosure is required by law or is necessary to protect rights, safety or the service.',
    ],
  },
  {
    title: 'Public and shared content',
    body: [
      'Some features let users create public or shareable links. Anyone who has access to a public link may be able to view the information shown on that page, including the names, teams and statistics it contains. Users should review what a link shows before sharing it. Removing or changing content in CrickTrack may not remove copies that other people have already saved or shared.',
    ],
  },
  {
    title: 'Business use and disclosure',
    body: [
      'We do not claim an unrestricted right to sell identifiable user data. If we propose to license, sell or otherwise disclose personal information to companies for their own purposes, we will provide the required notice and choices and obtain consent where applicable law requires it. This policy will be updated before any such sharing begins to identify the information involved, the categories of recipients, the purposes and the choices available to users.',
      'Aggregated or de-identified information may be used for analysis or business purposes only where it cannot reasonably be used to identify a person and applicable law permits that use.',
    ],
  },
  {
    title: 'International processing',
    body: [
      'CrickTrack can be used from different countries, and information may be processed in countries other than the one where you live, subject to applicable legal requirements and safeguards. Privacy rights and rules differ by country.',
    ],
  },
  {
    title: 'Retention and security',
    body: [
      'We keep information for as long as it is needed to provide the service, meet legal obligations, resolve disputes and enforce our agreements. Retention periods depend on the type of information and its purpose. We use measures intended to protect information, but no online service can guarantee absolute security.',
    ],
  },
  {
    title: 'Your choices and privacy rights',
    body: [
      'Depending on where you live, you may have rights to request access to, correction of, deletion of or a copy of your personal information, or to object to or restrict certain processing. You may also have the right to withdraw consent where processing is based on consent. To make a request, email us at the address below. We may need to verify your request and may be unable to fulfil it in some circumstances allowed by law.',
    ],
  },
  {
    title: 'Account deletion',
    body: [
      'You can delete your CrickTrack account from the Settings page inside the app. The account-deletion feature removes your account record and signs you out, and it cannot be undone; returning later requires a new invite.',
      'Deleting your account does not automatically remove every cricket record, scorecard, photo or other content you created. To ask about those records, or to request deletion of content linked to your account, email us at the address below.',
    ],
  },
  {
    title: 'Children’s use',
    body: [
      'CrickTrack is designed to be family friendly and suitable for a general audience, including young children. Children may use the service only where permitted by the laws that apply where they live. Where local law requires a parent or guardian to consent to or supervise a child’s use, that requirement applies.',
      'Parents and guardians who believe a child has provided personal information inappropriately can contact us at the address below.',
    ],
  },
  {
    title: 'Changes to this policy',
    body: [
      'We may update this policy as CrickTrack or applicable requirements change. We will post the updated version on this page and revise the date shown at the top. Where required, we will provide additional notice or seek consent.',
    ],
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="max-w-3xl mx-auto">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-emerald-400 transition-colors mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to home
      </Link>

      <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
        Privacy Policy
      </h1>
      <p className="mt-3 text-slate-400">Last updated: {LAST_UPDATED}</p>

      <div className="mt-8 space-y-8 text-slate-300 leading-relaxed">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-white mb-2">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mb-3 last:mb-0">
                {paragraph}
              </p>
            ))}
            {section.list && (
              <ul className="list-disc pl-5 space-y-2 mb-3">
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {section.after?.map((paragraph) => (
              <p key={paragraph} className="mb-3 last:mb-0">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <section>
          <h2 className="text-xl font-semibold text-white mb-2">Contact</h2>
          <div className="rounded-2xl bg-slate-800/60 border border-slate-700/50 p-5 space-y-1 text-sm">
            <p className="text-slate-300">
              <span className="text-slate-400">Data controller / operator:</span>{' '}
              <span className="font-medium text-white">Siddhesh Manoj Sangle</span>
            </p>
            <p className="text-slate-300">
              <span className="text-slate-400">Privacy contact:</span>{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-emerald-400 hover:text-emerald-300"
              >
                <Mail className="w-3.5 h-3.5" />
                {CONTACT_EMAIL}
              </a>
            </p>
            <p className="text-slate-300">
              <span className="text-slate-400">Service:</span>{' '}
              <a
                href="https://cricktrack.com"
                className="font-medium text-emerald-400 hover:text-emerald-300"
              >
                cricktrack.com
              </a>
            </p>
          </div>
        </section>

        <p className="text-xs text-slate-500 pt-2 border-t border-slate-700/50">
          This policy explains how CrickTrack handles information. It is not legal advice, and
          privacy requirements differ between countries.
        </p>
      </div>
    </div>
  );
}