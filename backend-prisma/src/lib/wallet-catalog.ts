import { WalletEarnKind, WalletRewardKey } from "@prisma/client";

export const WALLET_REWARDS = [
  {
    key: WalletRewardKey.RESUME_REVIEW,
    title: "1:1 Resume Review",
    blurb: "Get your resume reviewed by our expert team.",
    credits: 150,
    worthLabel: "Worth ₹999",
  },
  {
    key: WalletRewardKey.EBOOK,
    title: "Digital Marketing eBook",
    blurb: "A complete starter guide to modern digital marketing.",
    credits: 100,
    worthLabel: "Worth ₹499",
  },
  {
    key: WalletRewardKey.PROMPT_SHEET,
    title: "AI Prompt Cheatsheet",
    blurb: "50+ prompts to write, plan, and ship faster.",
    credits: 30,
    worthLabel: "Worth ₹199",
  },
  {
    key: WalletRewardKey.MENTOR_SESSION,
    title: "30 min Mentor Session",
    blurb: "Book a 1:1 call with our expert team.",
    credits: 200,
    worthLabel: "Worth ₹1,499",
  },
  {
    key: WalletRewardKey.RESUME_BUILDER,
    title: "Resume Builder",
    blurb: "Fill a form and download a polished resume.",
    credits: 80,
    worthLabel: "Worth ₹399",
  },
] as const;

export const WALLET_EARN_ACTIONS = [
  {
    kind: "WEBINAR_ATTEND" as const,
    title: "Attend a Webinar",
    blurb: "Register and attend any live webinar.",
    credits: 99,
  },
  {
    kind: WalletEarnKind.LINKEDIN_POST,
    title: "Post on LinkedIn",
    blurb: "Share about Skylent. Our team reviews the post.",
    credits: 30,
  },
  {
    kind: WalletEarnKind.GOOGLE_REVIEW,
    title: "Google Review",
    blurb: "Leave a review. Our team confirms it.",
    credits: 20,
  },
  {
    kind: WalletEarnKind.REFERRAL,
    title: "Refer a Friend",
    blurb: "Invite a friend. You earn when they join.",
    credits: 100,
  },
] as const;

export function rewardByKey(key: WalletRewardKey) {
  return WALLET_REWARDS.find((item) => item.key === key);
}

export function earnCreditsFor(kind: WalletEarnKind) {
  const row = WALLET_EARN_ACTIONS.find((item) => item.kind === kind);
  return row?.credits ?? 0;
}
