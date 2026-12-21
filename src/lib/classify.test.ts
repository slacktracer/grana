import { assertEquals } from "@std/assert";

import type { ReferenceOperation, RuleBook } from "./classify.ts";
import {
  classifyNotification,
  classifyNotifications,
  findDuplicate,
  findInstallment,
  findNearDuplicate,
  findRule,
  normalizeText,
  toWallClock,
} from "./classify.ts";
import type { Notification } from "./notifications.ts";
import { formatProposalsCsv, toPayload } from "./proposals.ts";

const ruleBook: RuleBook = {
  accounts: {
    cards: { "1807": "MasterCard Inter", "5723": "MasterCard Inter" },
    cash: "Inter",
    credit: "MasterCard Inter",
  },
  fixed: [
    { category: "Serviços/Netflix", day: 24, pattern: "NETFLIX" },
  ],
  rules: [
    { category: "Tabaco/Cigarros", comments: "Doda.", pattern: "DODA EXPRESS" },
    {
      category: "Guloseimas/Sorvete",
      comments: "Cairú.",
      pattern: "SORVETERIA CAIRU",
    },
    { category: "Serviços/Netflix", pattern: "NETFLIX" },
  ],
};

const reference: ReferenceOperation[] = [
  {
    amount: -25990,
    at: "2026-11-11T22:50:00.000Z",
    atTimezone: "America/Sao_Paulo",
    category: { group: { name: "Venda" }, name: "Celular" },
    comments: "7/10. Namorada.",
  },
  {
    amount: -4000,
    at: "2026-11-06T22:47:00.000Z",
    atTimezone: "America/Sao_Paulo",
    category: { group: { name: "Tabaco" }, name: "Cigarros" },
    comments: "Doda.",
  },
];

const doda: Notification = {
  amount: -4000,
  at: "2026-12-06T19:47",
  cardFinal: "",
  kind: "debit",
  recipient: "DODA EXPRESS",
};

Deno.test("normalizeText folds case, accents and punctuation", () => {
  assertEquals(
    normalizeText({ value: "Sorveteria Cairú" }),
    "SORVETERIA CAIRU",
  );
  assertEquals(
    normalizeText({ value: "Patreon* Membership" }),
    "PATREON MEMBERSHIP",
  );
});

Deno.test("toWallClock reads the operation timezone", () => {
  assertEquals(
    toWallClock({
      at: "2026-11-30T23:02:00.000Z",
      timezone: "America/Sao_Paulo",
    }),
    "2026-11-30T20:02",
  );
  assertEquals(
    toWallClock({ at: "2026-11-30T23:02:00.000Z" }),
    "2026-11-30T23:02",
  );
});

// The November reference has this one on 06/11 at 19:47 local.
const dodaNovember: Notification = { ...doda, at: "2026-11-06T19:47" };

Deno.test("findDuplicate matches the same amount within a day", () => {
  assertEquals(
    findDuplicate({ notification: dodaNovember, reference })?.comments,
    "Doda.",
  );

  assertEquals(
    findDuplicate({
      notification: { ...dodaNovember, amount: -4100 },
      reference,
    }),
    undefined,
  );

  assertEquals(
    findDuplicate({
      notification: { ...dodaNovember, at: "2026-11-09T19:47" },
      reference,
    }),
    undefined,
  );
});

Deno.test("findNearDuplicate finds a near amount within a day only", () => {
  assertEquals(
    findNearDuplicate({
      notification: { ...dodaNovember, amount: -4200 },
      reference,
    })?.comments,
    "Doda.",
  );

  assertEquals(
    findNearDuplicate({ notification: dodaNovember, reference }),
    undefined,
  );

  assertEquals(
    findNearDuplicate({
      notification: { ...dodaNovember, amount: -6000 },
      reference,
    }),
    undefined,
  );

  assertEquals(
    findNearDuplicate({
      notification: {
        ...dodaNovember,
        amount: -4200,
        at: "2026-11-09T19:47",
      },
      reference,
    }),
    undefined,
  );
});

Deno.test("findInstallment continues an X/n series a month later", () => {
  const installment = findInstallment({
    notification: {
      amount: -25990,
      at: "2026-12-11T19:50",
      cardFinal: "1807",
      kind: "credit",
      recipient: "STUDIO Z",
    },
    reference,
  });

  assertEquals(installment, {
    category: "Venda/Celular",
    comment: "8/10.",
    current: 7,
    total: 10,
  });
});

Deno.test("findInstallment ignores a same-amount one-off", () => {
  assertEquals(
    findInstallment({ notification: doda, reference }),
    undefined,
  );
});

Deno.test("findRule matches through OCR spelling", () => {
  assertEquals(
    findRule({ recipient: "Sorveteria Cairu", rules: ruleBook.rules })
      ?.comments,
    "Cairú.",
  );
});

Deno.test("classifyNotification builds account, category and comments", () => {
  const { proposal } = classifyNotification({
    notification: doda,
    reference: [],
    ruleBook,
  });

  assertEquals(proposal, {
    account: "Inter",
    amount: -4000,
    at: "2026-12-06T22:47:00.000Z",
    category: "Tabaco/Cigarros",
    comments: "Doda.",
    flags: [],
    recipient: "DODA EXPRESS",
    type: "Expense",
  });
});

Deno.test("classifyNotification maps the card to an account", () => {
  const { proposal } = classifyNotification({
    notification: {
      amount: -5190,
      at: "2026-12-09T06:05",
      cardFinal: "5723",
      kind: "credit",
      recipient: "NETFLIX.COM",
    },
    reference: [],
    ruleBook,
  });

  assertEquals(proposal?.account, "MasterCard Inter");
  assertEquals(proposal?.category, "Serviços/Netflix");
  assertEquals(proposal?.flags, []);
});

Deno.test("classifyNotification flags an unmapped merchant and card", () => {
  const { proposal } = classifyNotification({
    notification: {
      amount: -6200,
      at: "2026-12-04T23:05",
      cardFinal: "9999",
      kind: "credit",
      recipient: "CarlosRodrigo",
    },
    reference: [],
    ruleBook,
  });

  assertEquals(proposal?.category, "Limbo/Não identificado");
  assertEquals(proposal?.comments, "CarlosRodrigo.");
  assertEquals(proposal?.flags, ["unmapped merchant", "card 9999 not mapped"]);
});

Deno.test("classifyNotification asks for the installment comment", () => {
  const { proposal } = classifyNotification({
    notification: {
      amount: -25990,
      at: "2026-12-11T19:50",
      cardFinal: "1807",
      kind: "credit",
      recipient: "STUDIO Z",
    },
    reference,
    ruleBook,
  });

  assertEquals(proposal?.category, "Venda/Celular");
  assertEquals(proposal?.comments, "8/10.");
  assertEquals(proposal?.flags, ["installment 8/10"]);
});

Deno.test("classifyNotification keeps a rule comment after the X/n prefix", () => {
  const { proposal } = classifyNotification({
    notification: {
      amount: -25990,
      at: "2026-12-11T19:50",
      cardFinal: "1807",
      kind: "credit",
      recipient: "STUDIO Z",
    },
    reference,
    ruleBook: {
      ...ruleBook,
      rules: [{
        category: "Venda/Celular",
        comments: "Namorada.",
        pattern: "STUDIO Z",
      }],
    },
  });

  assertEquals(proposal?.comments, "8/10. Namorada.");
});

Deno.test("classifyNotification drops what is already recorded", () => {
  const { duplicate, proposal } = classifyNotification({
    notification: dodaNovember,
    reference,
    ruleBook,
  });

  assertEquals(proposal, undefined);
  assertEquals(duplicate?.comments, "Doda.");
});

Deno.test("classifyNotifications reports fixed items that never showed up", () => {
  const jantar: Notification = {
    amount: -9890,
    at: "2026-12-02T19:53",
    cardFinal: "1807",
    kind: "credit",
    recipient: "IFOODCOM AGENCIA DE R",
  };

  const endOfMonth: Notification = {
    amount: -1000,
    at: "2026-12-28T12:00",
    cardFinal: "",
    kind: "debit",
    recipient: "PADARIA",
  };

  const withoutNetflix = classifyNotifications({
    notifications: [doda, jantar, endOfMonth],
    reference: [],
    ruleBook,
  });

  assertEquals(withoutNetflix.missingFixed, [
    "2026-12: NETFLIX (day 24) not in the notifications",
  ]);

  const withNetflix = classifyNotifications({
    notifications: [
      doda,
      jantar,
      endOfMonth,
      {
        ...doda,
        amount: -5190,
        at: "2026-12-22T20:00",
        recipient: "NETFLIX.COM",
      },
    ],
    reference: [],
    ruleBook,
  });

  assertEquals(withNetflix.missingFixed, []);
});

Deno.test("formatProposalsCsv keeps columns aligned and comma-free", () => {
  const { proposals } = classifyNotifications({
    notifications: [doda],
    reference: [],
    ruleBook,
  });

  const csv = formatProposalsCsv({ proposals });

  const lines = csv.trimEnd().split("\n");

  assertEquals(lines.length, 2);

  for (const line of lines) assertEquals(line.split(",").length, 12);
  assertEquals(lines[0].trimEnd().split(",").map((cell) => cell.trim()), [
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
  ]);
});

Deno.test("toPayload carries the fields operations create needs", () => {
  const { proposals } = classifyNotifications({
    notifications: [doda],
    reference: [],
    ruleBook,
  });

  assertEquals(toPayload({ proposal: proposals[0] }), {
    account: "Inter",
    amount: -4000,
    amountPerUnit: -4000,
    at: "2026-12-06T22:47:00.000Z",
    category: "Tabaco/Cigarros",
    comments: "Doda.",
    confirmed: true,
    type: "Expense",
    unitCount: 1,
  });
});
