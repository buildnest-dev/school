import type { InfoPage } from "./info-pages";

/**
 * Privacy, terms and cookie wording, written around what this product actually collects and stores.
 * Change LEGAL_VERSION whenever the privacy wording changes: it is recorded with each consent.
 */
export const LEGAL_VERSION = "2026-12-20";
const UPDATED = "Last updated: 20 December 2026.";
const CONTACT =
  "Send it through the Get started form on this website and write “Privacy request” with what you need. If your request is about school records, you can also write to your school office.";

export const PRIVACY: InfoPage = {
  draft: true,
  intro: `How ZAQSA School collects, uses and protects personal data, under the Digital Personal Data Protection Act, 2023 (DPDP Act) and the DPDP Rules, 2025. ${UPDATED}`,
  sections: [
    {
      title: "1. Who is responsible",
      body: [
        "ZAQSA (“we”, “us”) runs ZAQSA School.",
        "When you ask for a demo, sign up or write to us, we decide why your data is used: we are the Data Fiduciary.",
        "For the records a school keeps about its students, parents and staff, the school is the Data Fiduciary. We process those records for the school, on its instructions, as its Data Processor.",
      ],
    },
    {
      title: "2. What we collect when you ask for a demo or sign up",
      body: [
        "Your name, work e-mail, mobile number, role, school or group name, school address, school board and anything you type in a message.",
        "Your network (IP) address, used for a short time to stop spam and repeated requests.",
        "Purpose: to contact you about the demo or your sign-up, set up your school if you join, and keep a record of that conversation. We do not sell this data or use it for advertising.",
      ],
    },
    {
      title: "3. What a school records in the product",
      body: [
        "Students: name, date of birth, gender, class, admission details, address, photo, documents such as birth and transfer certificates, the last four digits of Aadhaar if the school enters them, attendance, marks, homework, and medical information the school chooses to record.",
        "Parents and guardians: names, phone numbers, e-mail, occupation and relationship to the child, meeting requests, messages and fee payment records.",
        "Staff: name, contact details, role, attendance, leave, salary and payslips.",
        "School bus: routes, stops and, while a trip is running, the location of the bus.",
        "Accounts: e-mail, password (stored only in a scrambled, one-way form) and sign-in sessions.",
      ],
    },
    {
      title: "4. Why it is used, and on what basis",
      body: [
        "With your consent: demo requests, sign-up requests and optional phone notifications.",
        "For the school: running admissions, classes, fees, payroll, transport and communication, on the basis of the consent the school obtains or another lawful use the DPDP Act allows.",
        "For safety and law: keeping the service secure, preventing misuse, and meeting legal duties.",
      ],
    },
    {
      title: "5. Children’s data",
      body: [
        "Under the DPDP Act a child is anyone under 18. Schools add children’s records; children do not send us demo requests.",
        "The school is responsible for obtaining verifiable consent from a parent or lawful guardian wherever the law requires it. The DPDP Rules give educational institutions limited exemptions, for example for tracking attendance, educational activities and safety during school transport.",
        "We do not use children’s data for advertising, and we do not track or profile children for marketing.",
      ],
    },
    {
      title: "6. Who sees it",
      body: [
        "People in the same school, limited by their role. Parents see only their own children. One school cannot open another school’s records.",
        "Authorised ZAQSA staff, only as needed to set up, support and secure the service.",
        "Service providers who work for us: Vercel (website hosting), Neon (database), Brevo (sending e-mail), Google Firebase (approval of ZAQSA team sign-ins), and the push service of your browser if you turn notifications on.",
        "The home page loads fonts from Google and pictures from Unsplash, so those companies receive your IP address when you open it.",
        "Government or law-enforcement bodies, only when the law requires it.",
      ],
    },
    {
      title: "7. Where it is kept",
      body: [
        "The application and database are hosted in Singapore. Some providers may process data in other countries. We transfer data outside India only as the DPDP Act and other Indian law allow.",
      ],
    },
    {
      title: "8. How long it is kept",
      body: [
        "Demo and sign-up details: while we are discussing the service with you, and until you withdraw consent or the data is no longer needed.",
        "School records: for as long as the school uses the service and as the school decides or the law requires.",
        "Data and processing logs that the DPDP Rules require to be kept are retained for at least one year, even after a deletion request.",
      ],
    },
    {
      title: "9. How it is protected",
      body: [
        "Encrypted connections, one-way password storage, access by role, separation of each school’s records, limits on repeated sign-in attempts and an audit history of important actions.",
        "No system is perfectly secure. If a personal data breach happens, we will inform the affected school and persons without delay and the Data Protection Board of India as the law requires. For school records, we inform the school so it can meet its own duties.",
      ],
    },
    {
      title: "10. Your rights",
      body: [
        "You may ask for a summary of your personal data and who it has been shared with; ask for it to be corrected, completed, updated or erased; withdraw your consent as easily as you gave it; and nominate another person to use your rights if you die or cannot act.",
        "Withdrawing consent stops further use based on it. It does not undo what was lawfully done before.",
        CONTACT,
      ],
    },
    {
      title: "11. Grievances and complaints",
      body: [
        "Raise a grievance with us first, the same way. We will respond within the period the law allows, which is no longer than 90 days.",
        "If you are not satisfied, you may complain to the Data Protection Board of India.",
      ],
    },
    {
      title: "12. Your duties",
      body: [
        "The DPDP Act asks you to give true information, not to pretend to be someone else, and not to file false or frivolous complaints.",
      ],
    },
    {
      title: "13. Changes and language",
      body: [
        "We will change the date above when this notice changes, and ask for consent again where the law needs it. You may ask for this notice in English or a language listed in the Eighth Schedule of the Constitution.",
      ],
    },
  ],
};

export const TERMS: InfoPage = {
  draft: true,
  intro: `The agreement for using ZAQSA School and this website. ${UPDATED}`,
  sections: [
    {
      title: "1. Acceptance",
      body: [
        "By using this website or the product you agree to these terms and to the Privacy Policy. If you act for a school, you confirm that you are allowed to agree for it.",
      ],
    },
    {
      title: "2. The service",
      body: [
        "ZAQSA School is online software for admissions, attendance, academics, fees, payroll, library, transport and communication. Features depend on the school’s plan.",
        "Screens and figures on the website are sample data. A demo request does not create a contract to buy.",
      ],
    },
    {
      title: "3. Accounts",
      body: [
        "Keep your password and codes to yourself. Tell your school or us at once if someone else may have used your account. You are responsible for what is done with it through your own carelessness.",
      ],
    },
    {
      title: "4. Acceptable use",
      body: [
        "Use the product only for lawful school work. Do not try to reach records you are not allowed to see, upload unlawful or harmful content, disturb or test the security of the service without written permission, copy or resell it, or use automated tools against it.",
      ],
    },
    {
      title: "5. School responsibilities",
      body: [
        "The school owns its records and is responsible for their accuracy, for its lawful right to record them, for notices and consents (including parental consent for children), and for giving each person only the access they need.",
        "Salary, fee and tax figures come from what the school enters. The school must check them. The product does not give legal, tax or accounting advice.",
      ],
    },
    {
      title: "6. Plans and payment",
      body: [
        "Price, billing period and limits are those agreed with the school. When a plan lapses, records can still be read and exported as the plan agreement allows.",
      ],
    },
    {
      title: "7. Ownership",
      body: [
        "The software, design and ZAQSA name and logo belong to ZAQSA. School names, logos and records belong to the school, which allows us to use them to provide the service.",
      ],
    },
    {
      title: "8. Availability and changes",
      body: [
        "We work to keep the service available but do not promise it will never stop. Maintenance, internet or provider failures may interrupt it. We may improve or change features.",
      ],
    },
    {
      title: "9. Suspension and ending",
      body: [
        "We may suspend access for misuse, a security risk, non-payment or a legal requirement. A school may stop using the service by telling us, and should export its records first.",
      ],
    },
    {
      title: "10. Liability",
      body: [
        "To the extent the law allows, the service is provided as is, and we are not liable for indirect or consequential losses, or for loss caused by wrong data entered by users. Nothing here limits liability that cannot be limited by law, or your rights under the DPDP Act.",
      ],
    },
    {
      title: "11. Law and disputes",
      body: [
        "These terms follow the laws of India. Please write to us first so we can try to settle a dispute. Otherwise it goes to the competent courts in India.",
      ],
    },
    {
      title: "12. Changes and contact",
      body: [
        "We may update these terms and will change the date above. Important changes will be told to schools. To contact us, use the Get started form on this website.",
      ],
    },
  ],
};

export const COOKIES: InfoPage = {
  draft: true,
  intro: `The cookies and browser storage ZAQSA School uses. ${UPDATED}`,
  sections: [
    {
      title: "1. What they are",
      body: [
        "A cookie is a small item a website saves in your browser. Browser storage is similar and stays on your device.",
      ],
    },
    {
      title: "2. Cookies we set",
      body: [
        "“sid” — keeps you signed in. Set only when you sign in. Lasts up to 12 hours and is removed when you sign out.",
        "“zdev” — remembers an approved browser for ZAQSA team sign-in. Set only for ZAQSA team accounts. Lasts 30 days.",
        "Both are strictly necessary and cannot be read by page scripts.",
      ],
    },
    {
      title: "3. Browser storage",
      body: [
        "Small items that remember your answer to the cookie pop-up, a notice you closed, the newest notification you have seen, and when a page last reloaded itself after an update.",
      ],
    },
    {
      title: "4. No advertising or analytics cookies",
      body: [
        "We do not set advertising, tracking or analytics cookies.",
        "The pop-up on our public pages tells you this and keeps your answer (“Accept” or “Only necessary”) in your browser storage. If we ever want to add optional cookies, we will say what they are for and ask you again before setting them.",
      ],
    },
    {
      title: "5. Other companies",
      body: [
        "The home page loads fonts from Google and pictures from Unsplash. They receive your IP address and browser details under their own policies.",
      ],
    },
    {
      title: "6. Your choices",
      body: [
        "You can delete or block cookies in your browser settings. Without the sign-in cookie you cannot stay signed in.",
      ],
    },
  ],
};
