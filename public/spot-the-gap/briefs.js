// Correct choices and explanations arrive after each committed pick.
const quizCases = [
  {
    title: "The extra $16,000",
    story:
      "Both sides count 8M CTV impressions. The rates match, but the seller’s invoice is $16,000 higher.",
    table: [
      ["Deal", "CPM", "Buyer", "Seller"],
      ["71", "$28", "3M", "4M"],
      ["82", "$12", "5M", "4M"],
      ["Total", "—", "$144,000", "$160,000"],
    ],
    ask: "Where’s the difference?",
    options: [
      "The seller added 10% to the buyer’s spend.",
      "The seller put more impressions on deal 71.",
      "The seller counted 1M extra impressions overall.",
    ],
  },
  {
    title: "Two midnights",
    story:
      "The seller reports 60,000 more impressions for January 8. Both exports cover the same campaign.",
    table: [
      ["Report", "Day starts", "Impressions"],
      ["Buyer", "00:00 UTC", "900,000"],
      ["Seller", "00:00 EST", "960,000"],
    ],
    ask: "What would you check first?",
    options: [
      "Subtract 60,000 from the seller’s count.",
      "Compare January 8 as shown in each export.",
      "Pull the same 24 hours in UTC on both sides.",
    ],
  },
  {
    title: "Where’s deal 204?",
    story:
      "Deal 204 went live at noon. It’s 12:30 p.m., and your DV360 export only covers activity through 11 a.m.",
    table: [
      ["Deal ID", "Plan", "Report"],
      ["202", "Active", "$760"],
      ["203", "Active", "$0"],
      ["204", "Active", "No row"],
    ],
    ask: "What can you say about deal 204?",
    options: [
      "We can’t tell what it spent yet.",
      "It spent $0, just like deal 203.",
      "The buyer paused it right after launch.",
    ],
  },
  {
    title: "A credit for 12,000?",
    story:
      "The buyer wants a credit for every auction win missing from the billing report.",
    table: [
      ["Event", "Count"],
      ["Auction wins", "120,000"],
      ["Billable events", "108,000"],
      ["Difference", "12,000"],
    ],
    ask: "What’s your first move?",
    options: [
      "Flag 10% of the inventory as fraud.",
      "Check when a win becomes billable.",
      "Bill all 120,000 wins at the winning CPM.",
    ],
  },
  {
    title: "The DV360 invoice",
    story:
      "The buyer sees a $9,600 gap between media cost and billable cost. The dates and currency match, and all charges are here.",
    table: [
      ["Line item", "Amount"],
      ["Media cost", "$120,000"],
      ["Platform fee", "$7,200"],
      ["Data fees", "$2,400"],
      ["Billable cost", "$129,600"],
    ],
    ask: "How much is still unexplained?",
    options: [
      "$9,600. Neither fee counts.",
      "$2,400. Only the platform fee counts.",
      "$0. Both fees count.",
    ],
  },
];
