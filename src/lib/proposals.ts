import type { Proposal } from "./classify.ts";

export type Payload = {
  account: string;
  amount: number;
  amountPerUnit: number;
  at: string;
  category: string;
  comments: string;
  confirmed: boolean;
  type: "Expense" | "Income";
  unitCount: number;
};

export const PROPOSAL_COLUMNS = [
  "local_date",
  "local_time",
  "at_utc",
  "cents",
  "amount",
  "type",
  "account",
  "category",
  "recipient",
  "comments",
  "flags",
  "your_comment",
];

const RIGHT_ALIGNED = new Set(["cents", "amount"]);

const padStart = (value: string): string => {
  const date = new Date(value);

  const day = String(date.getDate()).padStart(2, "0");

  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
};

const padTime = (value: string): string => {
  const date = new Date(value);

  return `${String(date.getHours()).padStart(2, "0")}:${
    String(date.getMinutes()).padStart(2, "0")
  }`;
};

export const toPayload = ({ proposal }: { proposal: Proposal }): Payload => ({
  account: proposal.account,
  amount: proposal.amount,
  amountPerUnit: proposal.amount,
  at: proposal.at,
  category: proposal.category,
  comments: proposal.comments,
  confirmed: true,
  type: proposal.type,
  unitCount: 1,
});

export const toProposalCells = (
  { proposal }: { proposal: Proposal },
): string[] => [
  padStart(proposal.at),
  padTime(proposal.at),
  proposal.at.slice(0, 16) + "Z",
  String(proposal.amount),
  (proposal.amount / 100).toFixed(2),
  proposal.type,
  proposal.account,
  proposal.category,
  proposal.recipient,
  proposal.comments,
  proposal.flags.join("; "),
  "",
];

export const formatProposalsCsv = (
  { proposals }: { proposals: Proposal[] },
): string => {
  const rows = proposals.map((proposal) => toProposalCells({ proposal }));

  const widths = PROPOSAL_COLUMNS.map((column, index) =>
    Math.max(column.length, ...rows.map((row) => row[index].length))
  );

  const format = (cells: string[]): string =>
    cells
      .map((cell, index) => {
        const cleaned = cell.replace(/[,\t]/g, ";");

        return PROPOSAL_COLUMNS[index] &&
            RIGHT_ALIGNED.has(PROPOSAL_COLUMNS[index])
          ? cleaned.padStart(widths[index])
          : cleaned.padEnd(widths[index]);
      })
      .join(",")
      .trimEnd();

  const header = format(
    PROPOSAL_COLUMNS.map((column, index) =>
      RIGHT_ALIGNED.has(column) ? column.padStart(widths[index]) : column
    ),
  );

  return [header, ...rows.map(format)].join("\n") + "\n";
};

export const formatProposalLine = (
  { proposal }: { proposal: Proposal },
): string => {
  const flags = proposal.flags.length ? `  [${proposal.flags.join("; ")}]` : "";

  return `${padStart(proposal.at)} ${padTime(proposal.at)} | ${
    proposal.type.padEnd(7)
  } | ${(proposal.amount / 100).toFixed(2).padStart(10)} | ${
    proposal.account.padEnd(16)
  } | ${proposal.category.padEnd(44)} | ${
    proposal.comments.padEnd(28)
  } | ${proposal.recipient}${flags}`;
};
