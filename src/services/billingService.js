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
    transactionId: "TU-261216-0842",
  },
};

const paymentHistory = [
  {
    projectName: "Campus Marketplace",
    date: "16 Dec 2026",
    transactionId: "TU-261216-0842",
    amount: "₦2,000",
    status: "Paid",
    receiptId: "TU-261216-0842",
  },
  {
    projectName: "Accessibility Map",
    date: "22 Nov 2026",
    transactionId: "TU-261122-0619",
    amount: "₦2,000",
    status: "Paid",
    receiptId: "TU-261122-0619",
  },
  {
    projectName: "Accessibility Map",
    date: "21 Nov 2026",
    transactionId: "TU-261121-0617",
    amount: "₦2,000",
    status: "Failed",
  },
];

const paymentReceipts = [
  {
    id: "TU-261216-0842",
    projectCreator: "Ada Okafor",
    project: "Campus Marketplace",
    role: "Product Lead",
    transaction: "TU-261216-0842",
    paidOn: "16 Dec 2026",
    amountPaid: "₦2,000",
    status: "Paid",
  },
  {
    id: "TU-261122-0619",
    projectCreator: "Ada Okafor",
    project: "Accessibility Map",
    role: "Product Designer",
    transaction: "TU-261122-0619",
    paidOn: "22 Nov 2026",
    amountPaid: "₦2,000",
    status: "Paid",
  },
];

const waitForMockResponse = () =>
  new Promise((resolve) => setTimeout(resolve, 300));

export async function getBilling() {
  const requestedStatus = new URLSearchParams(window.location.search).get(
    "status",
  );
  const status = ["active", "expiring", "grace", "onHold"].includes(
    requestedStatus,
  )
    ? requestedStatus
    : "active";

  await waitForMockResponse();
  return {
    ...billingData,
    subscription: {
      ...billingData.subscription,
      status,
    },
  };
}

export async function getPaymentHistory() {
  await waitForMockResponse();
  return paymentHistory;
}

export async function getPaymentReceipt(id) {
  await waitForMockResponse();
  return paymentReceipts.find((receipt) => receipt.id === id) ?? null;
}

export async function finishBillingBuild() {
  await waitForMockResponse();
  // TODO: Replace this mock with the billing backend finish-build endpoint.
  return { buildStatus: "finished" };
}
