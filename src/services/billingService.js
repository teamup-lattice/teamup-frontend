const billingData = {
  subscription: {
    projectName: "Campus Marketplace",
    plan: "One-month project plan",
    expiresAt: "16 Jan 2027, 5:00 pm WAT",
    renewalDeadline: "23 Jan 2027, 5:00 pm WAT",
    renewalNote:
      "Renew before your subscription expires. If you miss that date, development continues for 7 more days.",
  },
  launchPayments: {
    summary: "One launch payment has been received.",
    status: "Active",
    projectName: "Campus Marketplace",
    fee: "₦2,000",
    paymentType: "One-time",
    creatorNote: "The project creator paid once to launch this project.",
  },
  recentTransaction: {
    date: "16 Dec 2026",
    projectName: "Campus Marketplace",
    amount: "₦2,000",
  },
};

export async function getBilling() {
  const requestedStatus = new URLSearchParams(window.location.search).get(
    "status",
  );
  const status = ["active", "expiring", "grace", "onHold"].includes(
    requestedStatus,
  )
    ? requestedStatus
    : "active";

  await new Promise((resolve) => setTimeout(resolve, 300));
  return {
    ...billingData,
    subscription: {
      ...billingData.subscription,
      status,
    },
  };
}
