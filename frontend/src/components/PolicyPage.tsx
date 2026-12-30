import { Link } from "@tanstack/react-router";

const policies = {
  "/shipping-policy": { title: "Shipping Policy", sections: [
    ["Delivery address", "Provide a complete delivery address, postal code, and reachable phone number. Review the address before confirming your order. Delivery options depend on your location and the seller."],
    ["Shipping charges", "Any shipping charge or free-shipping offer that applies will be shown in your bag or at checkout before you place the order."],
    ["Dispatch and delivery", "Marketplace sellers prepare and dispatch items. Items from different sellers may arrive separately, and delivery estimates can change due to courier or local conditions."],
    ["Tracking and delays", "Check your order details for available status updates. Contact marketplace support if an order is delayed or marked delivered but has not arrived."],
  ]},
  "/privacy-policy": { title: "Privacy Policy", sections: [
    ["Information we collect", "When you create an account, shop, or contact support, we may collect your name, email address, phone number, delivery address, account and order details, and messages you send us."],
    ["How we use and share information", "We use information to manage accounts, process purchases and returns, provide support, maintain marketplace security, and keep required business records. Sellers and delivery providers may receive information needed to fulfil an order."],
    ["Storage and choices", "Browser storage may keep session, cart, or preference information available. You can manage account details through your account. Clearing browser storage may remove saved session or cart information."],
    ["Retention and requests", "We retain information as needed to provide the service and meet legal, tax, security, or dispute-resolution requirements. You may request access, correction, or deletion through marketplace support, subject to records we must retain."],
  ]},
  "/returns-and-refunds": { title: "Returns & Refunds", sections: [
    ["Return window", "Request a return within seven days of delivery. Keep the item, tags, accessories, and original packaging together while the request is reviewed."],
    ["How to request a return", "Open the order in your account and submit a return request for the item, including the reason. If the option is unavailable, contact marketplace support with your order details."],
    ["Damaged, faulty, or incorrect items", "Describe the issue and keep photos of the item and packaging. Contact support with your order details so the request can be reviewed."],
    ["Review and refunds", "Follow the return instructions provided after your request is reviewed. Refund eligibility, amount, and timing are confirmed when the return is processed."],
  ]},
  "/terms-and-conditions": { title: "Terms & Conditions", sections: [
    ["Using the marketplace", "These terms apply when you browse or shop through the marketplace. Provide accurate account and delivery information, keep sign-in details private, and use the service lawfully."],
    ["Products and prices", "Review each listing, including seller, description, size, colour, availability, and price, before ordering. Applicable charges and the order total are shown at checkout."],
    ["Orders and payment", "Placing an order means you agree to pay the amount shown at checkout for the items ordered. Sellers may fulfil parts of an order separately."],
    ["Other policies", "Our Shipping Policy, Returns & Refunds page, and Privacy Policy describe those topics. Nothing here limits rights that apply under law."],
  ]},
};

export type PolicyPath = keyof typeof policies;

export default function PolicyPage({ path }: { path: PolicyPath }) {
  const policy = policies[path];
  return <main className="mx-auto max-w-3xl px-5 py-12 text-foreground sm:px-8">
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Marketplace policies</p>
    <h1 className="mt-3 text-4xl font-semibold">{policy.title}</h1>
    {policy.sections.map(([heading, body]) => <section key={heading} className="mt-8 space-y-2"><h2 className="text-xl font-semibold">{heading}</h2><p className="leading-7 text-muted-foreground">{body}</p></section>)}
    <p className="mt-10 border-t pt-5 text-sm text-muted-foreground"><Link to="/" className="underline">Return to the marketplace</Link></p>
  </main>;
}
