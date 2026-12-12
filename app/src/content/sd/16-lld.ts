import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'lld',
  track: 'sd',
  order: 16,
  title: 'Low-level design (LLD) & OOP',
  why: 'Interviews and day-to-day code structure.',
  level: 'Intermediate',
  duration: '3 weeks',
  tldr:
    'High-level design picks the boxes (services, databases, queues). **Low-level design** decides what goes *inside* one box: which classes exist, what each is responsible for, how they talk, and how the code stays easy to change. The toolkit is small: the four OOP ideas, a handful of principles (SOLID, DRY, KISS, YAGNI), ~20 named design patterns that are really just common shapes of good code, a way to sketch them (UML), and safe habits for code that runs on many threads at once.',
  analogy:
    'HLD is the city map: where the hospital, the station and the roads go. LLD is the floor plan of one building: which rooms exist, which doors connect them, where the plumbing runs. A great city with badly designed buildings is still a miserable place to live.',
  topics: [
    {
      title: 'OOP',
      subtopics: ['Encapsulation', 'Abstraction', 'Inheritance', 'Polymorphism', 'Composition over inheritance'],
      blocks: [
        { type: 'p', text: 'Object-oriented programming bundles **data** and the **behaviour** that operates on it into objects. Four ideas carry most of the weight. **Encapsulation**: an object hides its internal state and only allows changes through its own methods, so it can protect its rules (a bank account never goes negative). **Abstraction**: callers see a simple interface (“`send(message)`”) and not the messy details behind it (SMTP, retries, templates). **Inheritance**: a class can extend another and reuse its code (“a `SavingsAccount` is an `Account`”). **Polymorphism**: code written against an interface works with any object that implements it, and each object responds in its own way.' },
        { type: 'code', lang: 'typescript', title: 'encapsulation + abstraction + polymorphism', code: `
interface Notifier {                       // abstraction: WHAT, not HOW
  send(to: string, msg: string): void;
}
class EmailNotifier implements Notifier {
  send(to: string, msg: string) { /* SMTP details hidden here */ }
}
class SmsNotifier implements Notifier {
  send(to: string, msg: string) { /* Twilio details hidden here */ }
}

class Account {
  private balance = 0;                     // encapsulation: no direct writes
  deposit(amt: number) {
    if (amt <= 0) throw new Error("invalid amount");
    this.balance += amt;
  }
  withdraw(amt: number, n: Notifier) {     // polymorphism: any Notifier works
    if (amt > this.balance) throw new Error("insufficient funds");
    this.balance -= amt;
    n.send("owner", "withdrew " + amt);
  }
}` },
        { type: 'p', text: '**Composition over inheritance.** Inheritance creates a tight “is-a” link: change the parent and every child may break, and a class can only have one parent. Deep hierarchies (`Animal → Bird → FlyingBird → Penguin??`) get awkward fast. **Composition** builds objects by *having* other objects (“a `Car` has an `Engine`”) and delegating to them. You can swap parts at runtime, test them in isolation, and combine behaviours freely. Use inheritance for genuine, stable “is-a” relationships; reach for composition by default.' },
        {
          type: 'compare',
          items: [
            { title: 'Inheritance', points: ['`class Duck extends FlyingThing`', 'Reuse by being a subclass', 'Fixed at compile time', 'Fragile when the parent changes', 'Good for true, stable is-a hierarchies'] },
            { title: 'Composition', points: ['`class Duck { constructor(private fly: FlyBehaviour) }`', 'Reuse by holding a helper object', 'Swappable at runtime, easy to mock', 'More small classes', 'Default choice for sharing behaviour'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'If you write `class X extends Y` only to reuse a couple of methods, you probably want composition: give `X` a `Y` field instead.' },
      ],
    },
    {
      title: 'Design principles',
      subtopics: ['SOLID', 'DRY, KISS, YAGNI', 'Separation of concerns', 'Good coding principles'],
      blocks: [
        { type: 'p', text: '**SOLID** is five rules of thumb for classes that are easy to change. You will hear them in every code review and LLD interview, so learn them as questions you ask of code, not as laws.' },
        {
          type: 'table',
          head: ['Principle', 'Plain English', 'Smell when broken'],
          rows: [
            ['**S**ingle responsibility', 'A class has one reason to change', '`OrderService` that also formats emails and writes CSV reports'],
            ['**O**pen/closed', 'Add new behaviour by adding code, not editing old code', 'A growing `switch(type)` you edit for every new type'],
            ['**L**iskov substitution', 'A subclass must work anywhere its parent works', '`Square extends Rectangle` breaks `setWidth`; `Penguin.fly()` throws'],
            ['**I**nterface segregation', 'Many small interfaces beat one fat one', 'Classes implementing methods with `throw new Error("not supported")`'],
            ['**D**ependency inversion', 'Depend on interfaces; inject the concrete thing', '`new MySqlRepo()` hard-coded inside business logic, impossible to test'],
          ],
        },
        { type: 'code', lang: 'typescript', title: 'dependency inversion in practice', code: `
interface OrderRepo { save(o: Order): Promise<void>; }

class OrderService {
  constructor(private repo: OrderRepo) {}       // injected, not created here
  async place(o: Order) {
    // business rules only; no SQL, no HTTP
    await this.repo.save(o);
  }
}

new OrderService(new PostgresOrderRepo(pool));  // production
new OrderService(new InMemoryOrderRepo());      // unit tests: fast, no DB` },
        { type: 'p', text: '**DRY, KISS, YAGNI.** **DRY** (Don’t Repeat Yourself): each piece of *knowledge* (a tax rule, a validation) should live in one place, so a change happens once. It is about knowledge, not identical-looking lines; merging two things that merely look similar creates coupling. **KISS** (Keep It Simple, Stupid): the simplest design that works is easiest to read, test and debug. **YAGNI** (You Aren’t Gonna Need It): do not build plugin systems, config options or abstractions for futures nobody has asked for; add them when the second real use case shows up.' },
        { type: 'p', text: '**Separation of concerns** means each part of the code deals with one kind of problem. The classic layering: **controller/handler** (HTTP, parsing, status codes) → **service** (business rules) → **repository** (database access) → **domain model** (the entities and their invariants). When the database changes, only repositories change; when the API format changes, only controllers change. The same idea applies at every scale, from functions to microservices.' },
        { type: 'p', text: '**Good coding principles** that make LLD answers and real code better: name things for what they mean (`unpaidInvoices`, not `list2`); keep functions short and at one level of abstraction; prefer **immutable** data and pure functions where possible; **fail fast** with clear errors at boundaries (validate input once, at the edge); avoid boolean flag parameters (`render(true, false)`); program to interfaces; write the test first or at least alongside; and leave code a little cleaner than you found it.' },
        { type: 'callout', tone: 'warn', text: 'Principles pull against each other: DRY taken too far produces premature abstractions that break KISS. When in doubt, duplicate twice, abstract on the third time (“rule of three”).' },
      ],
    },
    {
      title: 'Design patterns: creational',
      subtopics: ['Singleton', 'Factory', 'Abstract factory', 'Builder', 'Prototype'],
      blocks: [
        { type: 'p', text: 'Creational patterns are about **how objects get created**, so that calling code does not have to know the exact concrete class or the fiddly construction steps.' },
        {
          type: 'table',
          head: ['Pattern', 'Problem it solves', 'Everyday example'],
          rows: [
            ['Singleton', 'Exactly one instance shared by everyone', 'A config object, a connection pool, a logger'],
            ['Factory (method)', 'Caller wants “a payment processor for UPI” without knowing the class', '`PaymentFactory.create("upi")`'],
            ['Abstract factory', 'Create a whole **family** of related objects that must match', '`DarkThemeFactory` makes dark buttons, dark inputs, dark menus'],
            ['Builder', 'Object with many optional parts; avoid a 12-argument constructor', '`HttpRequest.builder().url(u).header(h).timeout(5).build()`'],
            ['Prototype', 'Make new objects by cloning a configured template', 'Clone a game enemy template, a document template, a default config'],
          ],
        },
        { type: 'p', text: '**Singleton** guarantees one instance and a global access point. Useful for genuinely shared resources, but it is global state in disguise: it hides dependencies and makes tests leak into each other. Modern code prefers creating one instance at startup and **injecting** it. **Factory** centralises the `if type == ...` decision of which class to instantiate, so adding a new type touches one place. **Abstract factory** goes one level up: a factory of factories that guarantees all created objects belong to the same family (AWS vs GCP clients, light vs dark widgets).' },
        { type: 'code', lang: 'typescript', title: 'factory + builder', code: `
// Factory: callers ask by name, never "new" a concrete class
interface PaymentProcessor { pay(amount: number): void; }
class CardProcessor implements PaymentProcessor { pay(a: number) {} }
class UpiProcessor  implements PaymentProcessor { pay(a: number) {} }

class PaymentFactory {
  static create(kind: "card" | "upi"): PaymentProcessor {
    if (kind === "card") return new CardProcessor();
    return new UpiProcessor();                 // add new kinds here only
  }
}

// Builder: readable construction of an object with many optional fields
class Pizza { constructor(public size: string, public toppings: string[], public extraCheese: boolean) {} }
class PizzaBuilder {
  private size = "M"; private toppings: string[] = []; private cheese = false;
  setSize(s: string)  { this.size = s; return this; }
  add(t: string)      { this.toppings.push(t); return this; }
  extraCheese()       { this.cheese = true; return this; }
  build()             { return new Pizza(this.size, this.toppings, this.cheese); }
}
const p = new PizzaBuilder().setSize("L").add("olives").extraCheese().build();` },
        { type: 'p', text: '**Prototype** creates objects by copying an existing, already-configured instance instead of building from scratch. Handy when construction is expensive (loaded from a file, computed) or when users design templates at runtime. The thing to get right is **deep vs shallow copy**: a shallow clone shares nested lists, so editing the copy edits the original. In JS, `structuredClone(obj)` does a deep copy; in Python, `copy.deepcopy`.' },
        { type: 'callout', tone: 'tip', text: 'In interviews, mention that a thread-safe lazy Singleton needs care (double-checked locking, or just create it eagerly at startup), and that dependency injection usually replaces Singleton in real codebases.' },
      ],
    },
    {
      title: 'Design patterns: structural',
      subtopics: ['Adapter', 'Decorator', 'Facade', 'Proxy', 'Composite'],
      blocks: [
        { type: 'p', text: 'Structural patterns are about **how objects are wired together** to form bigger structures, usually by wrapping one object in another that has a useful shape.' },
        { type: 'p', text: '**Adapter** converts one interface into another that your code expects, like a travel plug adapter. You wrap a third-party SDK (`StripeClient.createCharge`) in your own `PaymentGateway.pay()` so the rest of the code never depends on the vendor. **Decorator** wraps an object with the **same** interface and adds behaviour before/after delegating: logging, caching, retries, metrics. You can stack them (`Retry(Cache(Log(repo)))`). **Facade** offers one simple entry point to a complicated subsystem: `checkout.placeOrder()` hides calls to inventory, pricing, payment and shipping.' },
        { type: 'code', lang: 'typescript', title: 'adapter and decorator', code: `
interface PaymentGateway { pay(cents: number): Promise<string>; }

// Adapter: wrap a vendor SDK behind OUR interface
class StripeAdapter implements PaymentGateway {
  constructor(private stripe: StripeSdk) {}
  async pay(cents: number) {
    const r = await this.stripe.charges.create({ amount: cents, currency: "inr" });
    return r.id;
  }
}

// Decorator: same interface, extra behaviour, stackable
class RetryingGateway implements PaymentGateway {
  constructor(private inner: PaymentGateway, private tries = 3) {}
  async pay(cents: number) {
    for (let i = 1; ; i++) {
      try { return await this.inner.pay(cents); }
      catch (e) { if (i >= this.tries) throw e; }
    }
  }
}
const gw: PaymentGateway = new RetryingGateway(new StripeAdapter(sdk));` },
        { type: 'p', text: '**Proxy** stands in for another object with the same interface to **control access** to it: a *virtual proxy* loads a heavy object lazily, a *protection proxy* checks permissions, a *remote proxy* hides that the real object lives on another machine (gRPC stubs are proxies), a *caching proxy* remembers results. Decorator and Proxy look the same in code; the difference is intent (add behaviour vs control access). **Composite** lets you treat a single object and a group of objects the same way, by giving both the same interface: a folder and a file both have `size()`; a folder’s size is the sum of its children’s. Menus, org charts, UI trees and expression trees are all composites.' },
        { type: 'code', lang: 'python', title: 'composite: files and folders', code: `
class File:
    def __init__(self, name, size): self.name, self._size = name, size
    def size(self): return self._size

class Folder:
    def __init__(self, name): self.name, self.children = name, []
    def add(self, node): self.children.append(node); return self
    def size(self): return sum(c.size() for c in self.children)  # same method, recursive

root = Folder("/").add(File("a.txt", 10)).add(Folder("img").add(File("b.png", 90)))
print(root.size())   # 100: caller never checks "is this a file or a folder?"` },
        { type: 'callout', tone: 'sde', text: 'You use these daily without naming them: Express/Koa middleware are decorators, an API gateway is a facade, an ORM lazy-loaded relation is a virtual proxy, and every vendor SDK wrapper you write is an adapter.' },
      ],
    },
    {
      title: 'Design patterns: behavioural',
      subtopics: ['Strategy', 'Observer', 'Command', 'State', 'Chain of responsibility', 'Template method'],
      blocks: [
        { type: 'p', text: 'Behavioural patterns are about **how objects share work and communicate**. Three of them come up constantly in real systems: Strategy, Observer and State.' },
        { type: 'p', text: '**Strategy** puts each variant of an algorithm (pricing rules, sorting, route finding, retry policy) in its own class behind a common interface. The *context* object holds a reference to “a strategy” and calls it, so you can swap behaviour at runtime and add new variants without editing the context. It replaces long `if/else` chains on a “mode” flag.' },
        {
          type: 'iso',
          scene: {
            title: 'Strategy: swap the pricing algorithm, keep Checkout unchanged',
            nodes: [
              { id: 'co', kind: 'server', x: 0, y: 2, label: 'Checkout', sub: 'context', desc: 'Holds a `PricingStrategy` field and calls `strategy.price(cart)`. Never checks which concrete strategy it has.' },
              { id: 'i', kind: 'code', x: 2.6, y: 2, label: 'PricingStrategy', sub: 'interface', color: 'slate', desc: '`interface PricingStrategy { price(cart: Cart): number }`. The contract every strategy fulfils.' },
              { id: 'reg', kind: 'box', x: 5.6, y: 0, label: 'RegularPrice', color: 'blue', desc: 'Sums item prices plus tax.' },
              { id: 'sale', kind: 'box', x: 5.6, y: 2.4, label: 'SalePrice', sub: '-20% sitewide', color: 'orange', desc: 'Applies a festival discount.' },
              { id: 'mem', kind: 'box', x: 5.6, y: 4.8, label: 'MemberPrice', sub: 'new class', color: 'green', appear: 4, desc: 'Added later as a brand-new class. Nothing else changed: the open/closed principle in action.' },
              { id: 'cfg', kind: 'doc', x: 0, y: 4.8, label: 'Feature flag', sub: 'which strategy?', desc: 'Config or a factory decides which strategy to inject, e.g. based on date or user tier.' },
            ],
            edges: [{ from: 'co', to: 'i' }, { from: 'i', to: 'reg', dashed: true }, { from: 'i', to: 'sale', dashed: true }, { from: 'i', to: 'mem', dashed: true }, { from: 'cfg', to: 'co' }],
            steps: [
              { title: 'Depend on the interface', text: 'Checkout only knows about `PricingStrategy`. Any class implementing `price(cart)` can be plugged in.', focus: ['co', 'i'], badges: [{ node: 'i', text: 'price(cart)', tone: 'info' }] },
              { title: 'A normal day', text: 'The injected strategy is `RegularPrice`. Checkout calls it; it returns the total.', focus: ['co', 'i', 'reg'], flows: [{ from: 'co', to: 'i', label: 'price(cart)' }, { from: 'i', to: 'reg' }], badges: [{ node: 'reg', text: '₹1,000', tone: 'info' }] },
              { title: 'Sale starts: swap at runtime', text: 'A flag flips. The factory now injects `SalePrice` into Checkout. No redeploy of checkout logic needed.', focus: ['cfg', 'co'], flows: [{ from: 'cfg', to: 'co', label: 'setStrategy(Sale)' }] },
              { title: 'Same call, new behaviour', text: 'Checkout makes exactly the same call, and now gets the discounted total.', focus: ['co', 'i', 'sale'], flows: [{ from: 'co', to: 'i', label: 'price(cart)' }, { from: 'i', to: 'sale' }], badges: [{ node: 'sale', text: '₹800', tone: 'good' }] },
              { title: 'Extend without editing', text: 'Product wants member pricing. You add one new class and register it. Checkout and the other strategies are untouched and their tests still pass.', focus: ['i', 'mem'], flows: [{ from: 'i', to: 'mem' }], badges: [{ node: 'mem', text: '+1 class, 0 edits', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Observer** (publish/subscribe inside one process) lets one object, the *subject*, notify many *observers* when something happens, without knowing who they are. The subject keeps a list of listeners and calls each one. It decouples “an order was placed” from “send email, reserve stock, add loyalty points”. Event emitters, UI listeners and domain events are observers; across services, the same idea becomes a message broker.' },
        {
          type: 'iso',
          scene: {
            title: 'Observer: one event, many independent reactions',
            nodes: [
              { id: 'os', kind: 'server', x: 0, y: 2, label: 'OrderService', sub: 'subject', color: 'purple', desc: 'Keeps a list of observers and calls `onOrderPlaced(order)` on each. Knows nothing about email or stock.' },
              { id: 'em', kind: 'box', x: 3, y: 0, label: 'EmailNotifier', desc: 'Observer: sends the confirmation email.' },
              { id: 'inv', kind: 'box', x: 3, y: 2.6, label: 'Inventory', desc: 'Observer: reserves stock for the ordered items.' },
              { id: 'an', kind: 'box', x: 3, y: 5.2, label: 'Analytics', desc: 'Observer: records a sale event for dashboards.' },
              { id: 'loy', kind: 'box', x: 6, y: 1.4, label: 'LoyaltyPoints', color: 'green', appear: 3, desc: 'A new observer added later, without touching OrderService.' },
            ],
            edges: [{ from: 'os', to: 'em' }, { from: 'os', to: 'inv' }, { from: 'os', to: 'an' }, { from: 'os', to: 'loy' }],
            steps: [
              { title: 'Observers subscribe', text: 'At startup each observer registers itself with the subject: `orders.subscribe(emailNotifier)`.', flows: [{ from: 'em', to: 'os', label: 'subscribe' }, { from: 'inv', to: 'os', label: 'subscribe' }, { from: 'an', to: 'os', label: 'subscribe' }] },
              { title: 'Something happens', text: 'An order is placed. The subject loops over its list and calls each observer with the event.', focus: ['os', 'em', 'inv', 'an'], flows: [{ from: 'os', to: 'em', label: 'onOrderPlaced' }, { from: 'os', to: 'inv', label: 'onOrderPlaced' }, { from: 'os', to: 'an', label: 'onOrderPlaced' }] },
              { title: 'Each reacts independently', text: 'Each observer does its own job. The subject neither knows nor cares what they do.', focus: ['em', 'inv', 'an'], badges: [{ node: 'em', text: 'email sent', tone: 'good' }, { node: 'inv', text: 'stock reserved', tone: 'good' }, { node: 'an', text: 'tracked', tone: 'good' }] },
              { title: 'Add a reaction for free', text: 'A new LoyaltyPoints observer subscribes. OrderService’s code did not change at all.', focus: ['loy', 'os'], flows: [{ from: 'loy', to: 'os', label: 'subscribe' }, { from: 'os', to: 'loy', label: 'onOrderPlaced' }], badges: [{ node: 'loy', text: '+50 points', tone: 'good' }] },
              { title: 'Isolate failures', text: 'Analytics throws. If observers run synchronously, that exception could fail the order. Catch per observer (or notify asynchronously via a queue) so one bad listener cannot break the others.', focus: ['os', 'an'], down: ['an'], badges: [{ node: 'os', text: 'try/catch each', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**State** lets an object change its behaviour when its internal state changes, by delegating to a *state object* instead of `switch(state)` blocks in every method. Each state class handles the actions that make sense in that state and decides the next state. Vending machines, order lifecycles (`Created → Paid → Shipped → Delivered`), TCP connections and elevators are natural fits. Invalid actions (“dispense before paying”) are rejected by the state class itself.' },
        {
          type: 'iso',
          scene: {
            title: 'State: a vending machine delegating to state objects',
            nodes: [
              { id: 'vm', kind: 'server', x: 0, y: 2.4, label: 'VendingMachine', sub: 'context', desc: 'Holds `state: State` and forwards every button press: `insertCoin() { this.state.insertCoin(this) }`.' },
              { id: 'idle', kind: 'box', x: 3, y: 0, label: 'IdleState', color: 'slate', desc: 'Waiting for money. `insertCoin` → HasCoin. `select` → “insert coin first”.' },
              { id: 'coin', kind: 'box', x: 6.2, y: 0.4, label: 'HasCoinState', color: 'blue', desc: 'Money inserted. `select(item)` → Dispensing. `refund` → Idle.' },
              { id: 'disp', kind: 'box', x: 6.2, y: 3.4, label: 'DispensingState', color: 'orange', desc: 'Drops the item, decrements stock, then moves to Idle or SoldOut.' },
              { id: 'sold', kind: 'box', x: 3, y: 4.6, label: 'SoldOutState', color: 'red', desc: 'No stock. `insertCoin` immediately refunds.' },
            ],
            edges: [{ from: 'vm', to: 'idle', dashed: true }, { from: 'idle', to: 'coin' }, { from: 'coin', to: 'disp' }, { from: 'disp', to: 'idle' }, { from: 'disp', to: 'sold' }],
            steps: [
              { title: 'Delegate to the current state', text: 'The machine starts in Idle. Every action is passed to the current state object; the machine itself has no `if/else` on state.', focus: ['vm', 'idle'], badges: [{ node: 'vm', text: 'state = Idle', tone: 'info' }] },
              { title: 'Wrong action, handled', text: 'Someone presses “select” without paying. IdleState answers “insert coin first”. No crash, no special case in the machine.', focus: ['vm', 'idle'], flows: [{ from: 'vm', to: 'idle', label: 'select(A3)' }], badges: [{ node: 'idle', text: 'rejected', tone: 'warn' }] },
              { title: 'Insert coin → HasCoin', text: 'IdleState accepts the coin and sets the machine’s state to HasCoin.', focus: ['idle', 'coin'], flows: [{ from: 'vm', to: 'idle', label: 'insertCoin' }, { from: 'idle', to: 'coin', label: 'next state' }], badges: [{ node: 'vm', text: 'state = HasCoin', tone: 'info' }] },
              { title: 'Select → Dispensing', text: 'HasCoinState validates the item and moves to Dispensing, which drops the snack.', focus: ['coin', 'disp'], flows: [{ from: 'coin', to: 'disp', label: 'select(A3)' }], badges: [{ node: 'disp', text: 'drop item', tone: 'good' }] },
              { title: 'Back to Idle', text: 'Stock remains, so Dispensing hands control back to Idle, ready for the next customer.', focus: ['disp', 'idle'], flows: [{ from: 'disp', to: 'idle', label: 'stock 4' }] },
              { title: 'Last item → SoldOut', text: 'When stock hits zero, Dispensing moves to SoldOut. Now `insertCoin` refunds automatically. Adding a new state means adding a class, not editing every method.', focus: ['disp', 'sold'], flows: [{ from: 'disp', to: 'sold', label: 'stock 0' }], badges: [{ node: 'sold', text: 'refund coins', tone: 'bad' }] },
            ],
          },
        },
        { type: 'p', text: '**Command** turns a request into an object (`{ execute(), undo() }`). Once actions are objects you can queue them, log them, retry them, send them over the network, and undo them by keeping a history stack. Text editor undo/redo, job queues and macro recording are commands. **Chain of responsibility** passes a request along a chain of handlers until one handles it (or each adds something): HTTP middleware (auth → rate limit → logging → handler), support-ticket escalation, approval workflows. **Template method** puts the fixed skeleton of an algorithm in a base class and lets subclasses fill in specific steps, e.g. `export()` always does open → writeHeader → writeRows → close, while CSV and PDF exporters override the write steps.' },
        { type: 'code', lang: 'typescript', title: 'command with undo, and a chain of handlers', code: `
interface Command { execute(): void; undo(): void; }
class InsertText implements Command {
  constructor(private doc: string[], private text: string) {}
  execute() { this.doc.push(this.text); }
  undo()    { this.doc.pop(); }
}
const history: Command[] = [];
function run(c: Command) { c.execute(); history.push(c); }
function undo() { history.pop()?.undo(); }

// Chain of responsibility: each handler either stops the chain or calls next()
type Handler = (req: Req, next: () => void) => void;
const auth: Handler      = (r, next) => r.user ? next() : r.reply(401);
const rateLimit: Handler = (r, next) => r.tooMany ? r.reply(429) : next();
const chain = [auth, rateLimit];
function handle(r: Req, i = 0) { if (i < chain.length) chain[i](r, () => handle(r, i + 1)); else r.reply(200); }` },
        { type: 'callout', tone: 'key', text: 'Spot the shape: a `switch` on *type* → Strategy or polymorphism; a `switch` on *status* → State; “and also notify X” → Observer; “run steps in a pipeline” → Chain of responsibility.' },
      ],
    },
    {
      title: 'Modelling',
      subtopics: ['UML class & sequence diagrams', 'Entity relationships'],
      blocks: [
        { type: 'p', text: '**UML class & sequence diagrams** are the two UML diagrams worth knowing. A **class diagram** shows classes (name, key fields, key methods) and the relationships between them: inheritance (hollow triangle arrow), interface implementation (dashed arrow), **association** (“uses”), **aggregation** (has-a, parts can exist alone: a `Team` has `Players`) and **composition** (has-a, parts die with the whole: an `Order` has `OrderLines`), with multiplicities like `1` and `*`. A **sequence diagram** shows objects as vertical lifelines and the messages between them in time order, top to bottom. It is the best way to explain a flow (“what happens when a user checks out?”) in a design doc.' },
        { type: 'code', lang: 'text', title: 'class diagram and sequence diagram, in text form', code: `
CLASS DIAGRAM
  ParkingLot 1 ◆──── * ParkingFloor 1 ◆──── * ParkingSpot   (composition)
  ParkingSpot <|── CompactSpot, LargeSpot, BikeSpot          (inheritance)
  Ticket ──> ParkingSpot , Ticket ──> Vehicle                (association)
  PaymentStrategy <|.. CardPayment, UpiPayment              (implements)

SEQUENCE: car enters
  Driver      EntryGate        ParkingLot        ParkingFloor
    |--arrive()-->|                 |                  |
    |             |--assignSpot()-->|                  |
    |             |                 |--findFree(size)->|
    |             |                 |<-----spot--------|
    |             |<----ticket------|                  |
    |<--ticket----|                 |                  |` },
        { type: 'p', text: '**Entity relationships** describe the data side: which entities exist and how many of one relate to another. **One-to-one** (user ↔ profile), **one-to-many** (customer → orders: a foreign key on the “many” side), **many-to-many** (students ↔ courses: needs a join table `enrollments(student_id, course_id)` that often carries its own data like grade). In LLD interviews, sketch the main entities and their cardinalities first; the classes and the tables usually fall out of it.' },
        {
          type: 'table',
          head: ['Relationship', 'Example', 'In code', 'In tables'],
          rows: [
            ['One-to-one', 'User ↔ Profile', '`user.profile: Profile`', 'FK + unique on profile.user_id'],
            ['One-to-many', 'Customer → Orders', '`customer.orders: Order[]`', 'FK orders.customer_id'],
            ['Many-to-many', 'Student ↔ Course', '`student.courses`, `course.students`', 'Join table enrollments'],
          ],
        },
        { type: 'callout', tone: 'sde', text: 'A sequence diagram in a PR description or design doc (Mermaid renders them in GitHub) saves reviewers more time than any paragraph of prose.' },
      ],
    },
    {
      title: 'Concurrency in code',
      subtopics: ['Locks, mutex, semaphore', 'Producer–consumer', 'Thread-safe data structures', 'Multithreading design patterns'],
      blocks: [
        { type: 'p', text: 'When several threads touch the same data, operations can interleave in ways that corrupt it: two threads read `count = 5`, both write `6`, and an increment is lost. That is a **race condition**. The fixes are tools that limit who can run critical code at once.' },
        { type: 'p', text: '**Locks, mutex, semaphore.** A **lock / mutex** (mutual exclusion) lets only one thread at a time into a *critical section*; others wait. A **read-write lock** allows many readers or one writer. A **semaphore** is a counter of permits: at most N threads at once, perfect for “max 10 concurrent DB connections” or limiting parallel downloads. A **condition variable** lets a thread sleep until another thread signals that something changed (“buffer no longer empty”). The classic dangers are **deadlock** (A holds lock 1 and waits for 2, B holds 2 and waits for 1; fix by always taking locks in the same order) and holding locks while doing slow I/O.' },
        { type: 'code', lang: 'python', title: 'mutex vs semaphore', code: `
import threading
count, lock = 0, threading.Lock()

def increment():
    global count
    with lock:                 # only one thread at a time in here
        count += 1             # read-modify-write is now safe

db_slots = threading.Semaphore(10)   # at most 10 threads use the DB at once

def query(sql):
    with db_slots:             # blocks if 10 are already in use
        return db.execute(sql)` },
        { type: 'p', text: '**Producer–consumer** decouples threads that create work from threads that do it, using a **bounded buffer** in between. Producers block when the buffer is full (natural *backpressure*, so memory cannot explode); consumers block when it is empty (no busy-waiting). It is the in-process version of a message queue, and the heart of thread pools, logging pipelines and web servers.' },
        {
          type: 'iso',
          scene: {
            title: 'Producer–consumer with a bounded buffer',
            nodes: [
              { id: 'p1', kind: 'cpu', x: 0, y: 0.6, label: 'Producer 1', color: 'blue', desc: 'Thread that creates work items (e.g. parsed requests) and calls `buffer.put(item)`.' },
              { id: 'p2', kind: 'cpu', x: 0, y: 3.6, label: 'Producer 2', color: 'blue', desc: 'Another producer thread. Blocks if the buffer is full.' },
              { id: 'buf', kind: 'queue', x: 3.2, y: 2.1, label: 'Bounded buffer', sub: 'capacity 3', color: 'teal', desc: 'A fixed-size queue guarded by one lock and two condition variables: `not_full` and `not_empty`.' },
              { id: 'lk', kind: 'lock', x: 3.2, y: 5, label: 'Lock + conds', sub: 'not_full · not_empty', desc: 'Only one thread changes the buffer at a time; waiting threads sleep on a condition instead of spinning.' },
              { id: 'c1', kind: 'cpu', x: 6.4, y: 0.6, label: 'Consumer 1', color: 'orange', desc: 'Worker thread calling `buffer.get()` in a loop.' },
              { id: 'c2', kind: 'cpu', x: 6.4, y: 3.6, label: 'Consumer 2', color: 'orange', desc: 'Another worker. Adding consumers increases throughput.' },
            ],
            edges: [{ from: 'p1', to: 'buf' }, { from: 'p2', to: 'buf' }, { from: 'buf', to: 'c1' }, { from: 'buf', to: 'c2' }, { from: 'buf', to: 'lk', dashed: true }],
            steps: [
              { title: 'Producers fill the buffer', text: 'Each `put` takes the lock, appends an item, signals `not_empty` and releases the lock.', focus: ['p1', 'p2', 'buf'], flows: [{ from: 'p1', to: 'buf', label: 'put(job1)' }, { from: 'p2', to: 'buf', label: 'put(job2)' }], badges: [{ node: 'buf', text: '2 / 3', tone: 'info' }] },
              { title: 'Full: producers wait', text: 'The buffer reaches capacity. Producer 2’s next `put` sleeps on `not_full`. This is backpressure: producers slow down to the consumers’ pace instead of eating all memory.', focus: ['p2', 'buf', 'lk'], flows: [{ from: 'p1', to: 'buf', label: 'put(job3)' }], badges: [{ node: 'buf', text: '3 / 3 FULL', tone: 'warn' }, { node: 'p2', text: 'WAITING', tone: 'warn' }] },
              { title: 'Consumer takes, signals', text: 'Consumer 1 takes an item and signals `not_full`, which wakes Producer 2.', focus: ['buf', 'c1', 'lk', 'p2'], flows: [{ from: 'buf', to: 'c1', label: 'get()' }, { from: 'lk', to: 'p2', label: 'notify not_full', color: 'green' }], badges: [{ node: 'buf', text: '2 / 3', tone: 'info' }] },
              { title: 'Empty: consumers wait', text: 'Consumers drain faster than producers fill. When the buffer is empty, `get` sleeps on `not_empty`. No CPU is wasted polling.', focus: ['c1', 'c2', 'buf'], flows: [{ from: 'buf', to: 'c2', label: 'get()' }], badges: [{ node: 'buf', text: '0 / 3', tone: 'info' }, { node: 'c1', text: 'WAITING', tone: 'warn' }] },
              { title: 'Clean shutdown', text: 'To stop, each producer puts a special “poison pill” item; a consumer that receives it exits its loop.', focus: ['p1', 'buf', 'c1', 'c2'], flows: [{ from: 'p1', to: 'buf', label: 'STOP' }, { from: 'buf', to: 'c1', label: 'STOP' }], badges: [{ node: 'c1', text: 'exited', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'bounded buffer from scratch (what queue.Queue does for you)', code: `
import threading, collections

class BoundedBuffer:
    def __init__(self, cap):
        self.q, self.cap = collections.deque(), cap
        self.lock = threading.Lock()
        self.not_full = threading.Condition(self.lock)
        self.not_empty = threading.Condition(self.lock)

    def put(self, item):
        with self.not_full:
            while len(self.q) >= self.cap:   # "while", not "if": wakeups can be spurious
                self.not_full.wait()
            self.q.append(item)
            self.not_empty.notify()

    def get(self):
        with self.not_empty:
            while not self.q:
                self.not_empty.wait()
            item = self.q.popleft()
            self.not_full.notify()
            return item` },
        { type: 'p', text: '**Thread-safe data structures** do the locking for you, usually more cleverly than a single big lock. Examples: Java’s `ConcurrentHashMap` (locks per bucket, lock-free reads), `AtomicInteger` and other atomics (compare-and-swap at the CPU level, no lock at all), `BlockingQueue` / Python’s `queue.Queue` (the bounded buffer above), and copy-on-write lists (great for rarely-changing listener lists). Rule of thumb: use the library’s concurrent collection rather than wrapping a plain map in your own lock, and remember that *two* thread-safe calls in a row (`if not map.contains(k): map.put(k, v)`) are not atomic together; use `putIfAbsent` / `computeIfAbsent`.' },
        { type: 'p', text: '**Multithreading design patterns.** **Thread pool**: a fixed set of worker threads pulling tasks from a queue, instead of a new thread per task. **Future / promise**: submit work, get a handle to the result later. **Immutable objects**: data that never changes needs no locks. **Thread confinement**: each piece of data is owned by one thread (Redis and Node’s event loop take this to the extreme). **Read-write lock** for read-heavy caches. **Double-checked locking** for lazy initialisation. **Actor model**: each actor owns its state and processes messages from its mailbox one at a time (Akka, Erlang). Most of them share one idea: *avoid sharing mutable state*, and when you must, share it in one well-guarded place.' },
        { type: 'callout', tone: 'warn', text: 'Never hold a lock while doing network or disk I/O, and never call unknown code (callbacks, observers) while holding a lock. Both are classic sources of deadlocks and latency spikes.' },
      ],
    },
    {
      title: 'Classic LLD problems',
      subtopics: ['Parking lot', 'Elevator', 'LRU cache', 'Rate limiter class', 'Splitwise', 'Chess / Tic-tac-toe', 'Library management', 'Vending machine'],
      blocks: [
        { type: 'p', text: 'LLD interviews (and real feature work) follow the same recipe: **clarify requirements** (what must it do, what is out of scope), **identify entities** (nouns become classes, verbs become methods), **define relationships and interfaces**, **pick patterns where they remove a real `if/else` or coupling**, then **write the core classes** and walk through one or two flows, finishing with concurrency and extensibility. Here is how that recipe lands on the classic problems.' },
        { type: 'p', text: '**Parking lot**: entities `ParkingLot`, `ParkingFloor`, `ParkingSpot` (subclasses by size), `Vehicle` (Car, Bike, Truck), `Ticket`, `EntryGate`, `ExitGate`, and a `PaymentStrategy` / `FeeStrategy` for pricing. The interesting parts are the **spot-assignment strategy** (nearest free spot of the right size), **concurrency** (two gates must not assign the same spot: lock per floor or atomic compare-and-set on the spot), and extensibility (EV charging spots, new pricing).' },
        {
          type: 'iso',
          scene: {
            title: 'Parking lot: objects collaborating on enter and exit',
            nodes: [
              { id: 'dr', kind: 'user', x: 0, y: 2, label: 'Driver', sub: 'car KA-01-1234', desc: 'Arrives with a vehicle of a given size.' },
              { id: 'en', kind: 'gateway', x: 2.6, y: 2, label: 'EntryGate', desc: 'Scans the vehicle, asks the lot for a spot, prints a ticket.' },
              { id: 'lot', kind: 'server', x: 5.2, y: 2, label: 'ParkingLot', sub: 'facade', color: 'purple', desc: 'Entry point for the domain. Owns floors and delegates spot search to a `SpotAssignmentStrategy`.' },
              { id: 'fl', kind: 'box', x: 7.8, y: 0.4, label: 'ParkingFloor', sub: 'lock per floor', desc: 'Keeps free spots by size (e.g. a min-heap per size by distance to the lift) and guards them with a lock.' },
              { id: 'sp', kind: 'box', x: 10.4, y: 2.6, label: 'Spot C-12', sub: 'CompactSpot', color: 'teal', desc: 'One parking spot. `occupy(vehicle)` and `vacate()`; knows whether it fits a given vehicle.' },
              { id: 'tk', kind: 'doc', x: 5.2, y: 4.8, label: 'Ticket', sub: 'id, spot, entryTime', desc: 'Created on entry, read on exit to compute the fee.' },
              { id: 'ex', kind: 'gateway', x: 2.6, y: 4.8, label: 'ExitGate', desc: 'Reads the ticket, asks the fee strategy for the amount, takes payment, frees the spot.' },
              { id: 'pay', kind: 'code', x: 0, y: 5.4, label: 'FeeStrategy', sub: 'hourly / flat', desc: 'Strategy interface for pricing, so weekend or event pricing is a new class, not an `if`.' },
            ],
            edges: [{ from: 'dr', to: 'en' }, { from: 'en', to: 'lot' }, { from: 'lot', to: 'fl' }, { from: 'fl', to: 'sp' }, { from: 'lot', to: 'tk' }, { from: 'ex', to: 'tk' }, { from: 'ex', to: 'pay' }, { from: 'ex', to: 'lot', dashed: true }],
            steps: [
              { title: 'Car arrives', text: 'The entry gate identifies the vehicle and its size.', focus: ['dr', 'en'], flows: [{ from: 'dr', to: 'en', label: 'arrive(car)' }] },
              { title: 'Find a spot', text: 'The gate asks the lot; the lot’s assignment strategy picks a floor with a free compact spot nearest the lift.', focus: ['en', 'lot', 'fl'], flows: [{ from: 'en', to: 'lot', label: 'assignSpot(COMPACT)' }, { from: 'lot', to: 'fl', label: 'findFree' }] },
              { title: 'Occupy safely', text: 'Under the floor lock, the spot is removed from the free list and marked occupied, so a second gate can never get the same spot.', focus: ['fl', 'sp'], flows: [{ from: 'fl', to: 'sp', label: 'occupy(car)' }], badges: [{ node: 'sp', text: 'occupied', tone: 'warn' }, { node: 'fl', text: 'locked', tone: 'info' }] },
              { title: 'Issue the ticket', text: 'The lot creates a ticket linking vehicle, spot and entry time, and the gate hands it over.', focus: ['lot', 'tk', 'en'], flows: [{ from: 'lot', to: 'tk', label: 'new Ticket' }], badges: [{ node: 'tk', text: 'T-881 · 10:02', tone: 'info' }] },
              { title: 'Exit and pay', text: 'At exit, the gate reads the ticket and asks the fee strategy for the amount; payment is taken.', focus: ['ex', 'tk', 'pay'], flows: [{ from: 'ex', to: 'tk', label: 'read' }, { from: 'ex', to: 'pay', label: 'fee(3h)' }], badges: [{ node: 'pay', text: '₹60', tone: 'good' }] },
              { title: 'Free the spot', text: 'The gate tells the lot to release the spot; the floor returns it to its free list.', focus: ['ex', 'lot', 'fl', 'sp'], flows: [{ from: 'ex', to: 'lot', label: 'release(C-12)' }, { from: 'fl', to: 'sp', label: 'vacate' }], badges: [{ node: 'sp', text: 'free', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'typescript', title: 'parking lot core skeleton', code: `
enum Size { BIKE, COMPACT, LARGE }
class Spot {
  private vehicle: Vehicle | null = null;
  constructor(public id: string, public size: Size) {}
  isFree() { return this.vehicle === null; }
  occupy(v: Vehicle) { this.vehicle = v; }
  vacate() { this.vehicle = null; }
}
interface FeeStrategy { fee(entry: Date, exit: Date): number; }
class HourlyFee implements FeeStrategy {
  fee(a: Date, b: Date) { return Math.ceil((+b - +a) / 3.6e6) * 20; }   // ₹20/hour
}
class ParkingLot {
  private tickets = new Map<string, Ticket>();
  constructor(private floors: Floor[], private feeStrategy: FeeStrategy) {}

  enter(v: Vehicle): Ticket {
    for (const f of this.floors) {
      const spot = f.takeFree(v.size);          // floor locks internally
      if (spot) {
        const t = new Ticket(crypto.randomUUID(), v, spot, new Date());
        this.tickets.set(t.id, t);
        return t;
      }
    }
    throw new Error("lot full");
  }
  exit(ticketId: string): number {
    const t = this.tickets.get(ticketId)!;
    t.spot.vacate();
    this.tickets.delete(ticketId);
    return this.feeStrategy.fee(t.entry, new Date());
  }
}` },
        { type: 'p', text: '**Elevator**: entities `ElevatorSystem` (dispatcher), `Elevator` (current floor, direction, state), `Request` (floor, direction), `Door`, `Button`. The core is the **scheduling strategy**: the SCAN / “elevator algorithm” keeps moving in one direction serving requests on the way, then reverses; the dispatcher assigns a hall call to the elevator with the lowest estimated cost. Each elevator is a **state machine** (Idle, MovingUp, MovingDown, DoorsOpen, Maintenance), which is the State pattern again.' },
        { type: 'p', text: '**LRU cache**: a hash map from key to a node in a **doubly linked list** ordered by recency. `get` moves the node to the front; `put` inserts at the front and evicts from the tail when over capacity. Both are O(1). Interview follow-ups: make it thread-safe (one lock, or segment the cache into shards each with its own lock), add TTL, and switch to LFU. (Full code is in the Caching chapter.) **Rate limiter class**: a `RateLimiter` interface with `allow(clientId): boolean` and strategy implementations (token bucket, sliding window). Token bucket keeps per-client `tokens` and `lastRefill`; on each call it refills based on elapsed time and spends one token if available.' },
        { type: 'code', lang: 'python', title: 'token-bucket rate limiter class', code: `
import time, threading

class TokenBucket:
    def __init__(self, capacity, refill_per_sec):
        self.cap, self.rate = capacity, refill_per_sec
        self.buckets = {}                     # client -> (tokens, last_ts)
        self.lock = threading.Lock()

    def allow(self, client) -> bool:
        with self.lock:
            now = time.monotonic()
            tokens, last = self.buckets.get(client, (self.cap, now))
            tokens = min(self.cap, tokens + (now - last) * self.rate)  # refill
            if tokens >= 1:
                self.buckets[client] = (tokens - 1, now)
                return True
            self.buckets[client] = (tokens, now)
            return False

limiter = TokenBucket(capacity=10, refill_per_sec=5)   # bursts of 10, 5/s sustained` },
        { type: 'p', text: '**Splitwise**: entities `User`, `Group`, `Expense` (payer, amount, participants), `Split` (Equal, Exact, Percent: a Strategy or small class hierarchy) and a **balance sheet** `balances[a][b]` = how much a owes b. Adding an expense updates balances; the interesting algorithm is **simplify debts**: compute each person’s net balance, then repeatedly settle the biggest debtor against the biggest creditor (two heaps), which minimises the number of transactions in practice. Store money as integers and handle rounding (who gets the extra paisa).' },
        { type: 'p', text: '**Chess / Tic-tac-toe**: `Game` (players, board, turn, status), `Board` (grid of `Cell`s), `Player`, `Move`, and for chess a `Piece` hierarchy where each subclass implements `validMoves(board)` (polymorphism, not a giant switch). Keep **move validation** in the pieces, **game rules** (check, checkmate, draw, win detection) in the game, and the move history as **Command** objects so undo works. For tic-tac-toe, check a win in O(1) per move by keeping running sums per row, column and diagonal.' },
        { type: 'p', text: '**Library management**: `Book` (the title, ISBN) vs `BookItem` (a physical copy with barcode and status), `Member`, `Librarian`, `Loan` (item, member, due date), `Reservation`, `Fine`. Key rules: max books per member, due dates and fines (a `FinePolicy` strategy), reservations notify the next member when a copy returns (Observer). Separating *Book* from *BookItem* is the insight interviewers look for. **Vending machine**: the **State** pattern from the behavioural section (Idle, HasCoin, Dispensing, SoldOut), plus `Inventory` (slot → product, count), `CoinHandler` (accept, compute change with a greedy algorithm over denominations, refund), and concurrency is simple because one machine serves one customer at a time.' },
        {
          type: 'table',
          head: ['Problem', 'Core entities', 'Patterns that fit', 'What interviewers probe'],
          rows: [
            ['Parking lot', 'Lot, Floor, Spot, Vehicle, Ticket, Gate', 'Strategy (assignment, fees), Factory (spots), Singleton/facade (lot)', 'Concurrent spot assignment, new vehicle types'],
            ['Elevator', 'System, Elevator, Request, Door', 'State, Strategy (scheduling), Observer (displays)', 'Dispatch algorithm, many elevators'],
            ['LRU cache', 'Cache, Node, DoublyLinkedList', 'Decorator (add TTL/metrics)', 'O(1) ops, thread safety'],
            ['Rate limiter', 'RateLimiter, Bucket/Window', 'Strategy (algorithm)', 'Per-client state, memory, distributed version'],
            ['Splitwise', 'User, Group, Expense, Split, Balance', 'Strategy (split types)', 'Simplify debts, rounding'],
            ['Chess / Tic-tac-toe', 'Game, Board, Piece, Player, Move', 'Polymorphism, Command (undo)', 'Move validation, win detection'],
            ['Library', 'Book, BookItem, Member, Loan, Reservation', 'Observer (reservations), Strategy (fines)', 'Book vs copy, limits, fines'],
            ['Vending machine', 'Machine, State, Inventory, CoinHandler', 'State', 'Invalid actions, change-making'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Interview flow that works: 3 min requirements → 5 min entities & relationships (draw a class diagram) → 15 min core classes in code → 5 min one sequence walkthrough → remaining time on concurrency, edge cases and “how would you add X?”.' },
      ],
    },
  ],
  sde: [
    'In code review, ask the SOLID questions: does this class have one reason to change? will the next variant mean editing this `switch`? can I unit-test this without a database (is the dependency injected)?',
    'When you see an `if/else` on a type or mode that keeps growing, refactor to Strategy or polymorphism; when you see one on a status, refactor to a State machine.',
    'Wrap every third-party SDK in your own interface (Adapter) and add retries, caching and metrics as Decorators, so swapping vendors or mocking in tests is a one-class change.',
    'Prefer composition and constructor injection over inheritance and singletons; it makes code easier to test and to change.',
    'Put a sequence diagram (Mermaid) in design docs and PR descriptions for any non-trivial flow; put a class/ER sketch in docs for new domains.',
    'For concurrent code, use the language’s concurrent collections, thread pools and bounded queues; never hold a lock across I/O, and review for check-then-act races.',
    'Before writing a new module, spend 15 minutes on the LLD recipe (requirements → entities → relationships → interfaces) and share it with a teammate; it prevents most rewrites.',
  ],
  project: 'Code a parking-lot system and an LRU cache with tests.',
  tools: 'Read: Head First Design Patterns, refactoring.guru',
};

export default chapter;
