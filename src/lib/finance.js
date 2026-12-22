const LEGAL_COSTS = 2500;
const SELLING_COST = 0.05;

// Canadian fixed mortgages compound semi-annually, so convert to a monthly rate.
const monthlyRate = (rate) => (1 + rate / 200) ** (1 / 6) - 1;

export function payment(loan, rate, years) {
  const i = monthlyRate(rate);
  return (loan * i) / (1 - (1 + i) ** -(years * 12));
}

export function balance(loan, rate, years, months) {
  const i = monthlyRate(rate);
  const growth = (1 + i) ** months;
  return loan * growth - (payment(loan, rate, years) * (growth - 1)) / i;
}

// Ontario land transfer tax. Toronto charges a matching tax on top (true below $2M).
export function landTransferTax(price, toronto) {
  const brackets = [[55000, 0.005], [250000, 0.01], [400000, 0.015], [2000000, 0.02], [Infinity, 0.025]];
  let tax = 0;
  let from = 0;
  for (const [to, rate] of brackets) {
    if (price > from) tax += (Math.min(price, to) - from) * rate;
    from = to;
  }
  return toronto ? tax * 2 : tax;
}

// The mortgage rate at which the payment equals net operating income.
function breakEvenRate(loan, noi, years) {
  if (loan <= 0) return Infinity;
  if (noi <= loan / (years * 12)) return null;
  let low = 0.0001;
  let high = 40;
  for (let n = 0; n < 60; n++) {
    const mid = (low + high) / 2;
    if (payment(loan, mid, years) < noi) low = mid;
    else high = mid;
  }
  return low;
}

export function analyse(condo, s) {
  const { price, fee } = condo;
  const downShare = s.down / 100;

  // Income and running costs, per month
  const rent = condo.rent * (1 + s.rentChange / 100);
  const vacancy = (rent * s.vacancy) / 100;
  const management = ((rent - vacancy) * s.management) / 100;
  const taxShare = ((s.assessed / 100) * condo.taxRate) / 12;
  const tax = price * taxShare;
  const noi = rent - vacancy - management - fee - tax - s.other;

  // Mortgage
  const loan = price * (1 - downShare);
  const mortgage = payment(loan, s.rate, s.amort);
  const principal = (loan - balance(loan, s.rate, s.amort, 12)) / 12;
  const cashFlow = noi - mortgage;
  const cashToClose = price * downShare + landTransferTax(price, condo.toronto) + LEGAL_COSTS;

  // Break-even points
  const perDollar = payment(1, s.rate, s.amort);
  const rentKept = (1 - s.vacancy / 100) * (1 - s.management / 100);
  const growth = (balance(loan, s.rate, s.amort, 60) + cashToClose - 60 * cashFlow) / (price * (1 - SELLING_COST));

  return {
    rent, vacancy, management, tax, principal, cashFlow, cashToClose,
    interest: mortgage - principal,
    totalCost: rent - cashFlow,
    grossYield: (rent * 12) / price,
    capRate: (noi * 12) / price,
    cashOnCash: (cashFlow * 12) / cashToClose,
    needRent: (fee + tax + s.other + mortgage) / rentKept,
    needPrice: Math.max(0, (noi + tax) / (taxShare + (1 - downShare) * perDollar)),
    needDown: noi < 0 ? null : Math.max(0, 1 - noi / perDollar / price),
    needRate: breakEvenRate(loan, noi, s.amort),
    needGrowth: growth > 0 ? growth ** 0.2 - 1 : null,
  };
}
