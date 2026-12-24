export interface Certificate {
  name: string;
  issuer: string;
  year: number;
  /**
   * This certificate's own badge on Credly, never the general profile: a
   * profile link would look like proof and prove nothing. Leave it out when
   * there is no badge, and the card shows no Verify link.
   */
  badgeUrl?: `https://www.credly.com/badges/${string}`;
}

const issuer = "Cisco Networking Academy";

/** The certificates shown as cards, in this order. The rest are on Credly. */
export const certificates: Certificate[] = [
  {
    name: "DevNet Associate",
    issuer,
    year: 2022,
    badgeUrl:
      "https://www.credly.com/badges/1fe55b64-c727-4e91-b6d4-2bd5fdec73cd",
  },
  {
    name: "Cybersecurity Essentials",
    issuer,
    year: 2022,
    badgeUrl:
      "https://www.credly.com/badges/ef8c6178-c8c7-417e-a863-dbb8800288a4",
  },
  // A partner course, with no badge on the owner's Credly profile.
  { name: "NDG Linux Unhatched", issuer, year: 2022 },
];
