import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'big-data',
  track: 'sd',
  order: 14,
  title: 'Data-intensive & big data systems',
  why: 'Analytics, pipelines and real-time processing.',
  level: 'Advanced',
  duration: '2–3 weeks',
  tldr:
    'Your production database is built to answer “what is order #42?” thousands of times a second. It is terrible at “what was revenue per country per week for two years?”. Big data systems are the second, separate world: data is **copied out** of production, **moved** through a pipeline (usually Kafka), **processed** in batches (Spark) or continuously (Flink), and **served** from stores built for scanning billions of rows. Counting things at that scale often means accepting a tiny, known error in exchange for huge savings.',
  analogy:
    'A supermarket till (OLTP) records each sale instantly, one at a time. Head office (OLAP) does not stand next to the till asking questions; every night the till rolls are shipped to the head-office warehouse, sorted into big ledgers, and analysts read those. Stream processing is a live ticker on the wall that updates every minute instead of every night.',
  topics: [
    {
      title: 'OLTP vs OLAP',
      subtopics: ['Row vs columnar storage', 'Data warehouses (Snowflake, BigQuery, Redshift)', 'Star / snowflake schema'],
      blocks: [
        { type: 'p', text: '**OLTP** (Online Transaction Processing) is your app database: many tiny reads and writes, each touching a few rows by primary key, with strict latency (milliseconds). **OLAP** (Online Analytical Processing) is the analytics side: few, huge queries that scan millions or billions of rows but only a handful of columns, and a few seconds is fine. The two workloads fight each other, so mature companies keep them on **separate systems** and copy data from one to the other.' },
        {
          type: 'compare',
          items: [
            { title: 'OLTP (Postgres, MySQL, DynamoDB)', points: ['“Get / update order 42”', 'Touches a few rows, all columns', 'Thousands of queries per second', 'Row-oriented storage, B-tree indexes', 'Normalised tables, strict transactions'] },
            { title: 'OLAP (Snowflake, BigQuery, ClickHouse)', points: ['“Revenue per country per week”', 'Scans billions of rows, few columns', 'Tens of queries per minute', 'Column-oriented storage, compression', 'Denormalised star schemas'] },
          ],
        },
        { type: 'p', text: '**Row vs columnar storage.** A row store writes each record’s fields next to each other on disk, which is perfect for “fetch this whole order”. A column store writes all values of *one column* together. A query like `SUM(amount)` then reads only the `amount` column (maybe 1/20th of the data), and because a column holds similar values (lots of repeated country codes) it compresses 5–10×. The flip side: inserting one row means touching every column file, so column stores prefer big batch loads over single-row updates.' },
        { type: 'code', lang: 'text', title: 'the same 3 orders, laid out two ways', code: `
ROW STORE (one record after another)
[42, "IN", 199.0, 2026-01-03] [43, "US", 25.5, 2026-01-03] [44, "IN", 80.0, 2026-01-04]

COLUMN STORE (one column after another)
id:      [42, 43, 44]
country: ["IN", "US", "IN"]        -> compresses to IN x2, US x1
amount:  [199.0, 25.5, 80.0]       -> SUM(amount) reads ONLY this
date:    [2026-01-03 x2, 2026-01-04]` },
        {
          type: 'iso',
          scene: {
            title: 'Getting data from OLTP into the warehouse',
            caption: 'Production and analytics live apart; change data capture (CDC) is the bridge.',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 2, label: 'Checkout API', desc: 'Your normal service. It writes one order at a time and needs millisecond responses.' },
              { id: 'pg', kind: 'db', x: 2.4, y: 2, label: 'Postgres', sub: 'OLTP · rows', color: 'blue', desc: 'Row-oriented production database, tuned for small reads and writes by primary key.' },
              { id: 'cdc', kind: 'pipeline', x: 4.8, y: 2, label: 'CDC', sub: 'Debezium', color: 'teal', desc: 'Change data capture: reads the database’s write-ahead log (WAL) and turns every insert/update/delete into an event, without querying the tables.' },
              { id: 'kafka', kind: 'queue', x: 7.2, y: 2, label: 'Kafka', sub: 'change events', desc: 'Durable log of every change. Many consumers (warehouse, search, cache invalidation) can read it independently.' },
              { id: 'wh', kind: 'db', x: 9.4, y: 2, label: 'Warehouse', sub: 'columnar', color: 'purple', desc: 'Snowflake / BigQuery / Redshift. Stores data by column, compressed, spread across many machines for parallel scans.' },
              { id: 'bi', kind: 'monitor', x: 9.4, y: 4.6, label: 'BI dashboard', sub: 'Looker / Metabase', desc: 'Charts and reports that run SQL against the warehouse.' },
              { id: 'an', kind: 'user', x: 6.8, y: 5.2, label: 'Analyst', desc: 'Asks big questions like “revenue by region for the last 2 years”.' },
            ],
            edges: [{ from: 'app', to: 'pg' }, { from: 'pg', to: 'cdc', dashed: true }, { from: 'cdc', to: 'kafka' }, { from: 'kafka', to: 'wh' }, { from: 'bi', to: 'wh' }, { from: 'an', to: 'bi' }],
            zones: [
              { id: 'oltp', x: -0.8, y: 0.8, w: 4.2, d: 2.4, label: 'OLTP: serves users', color: 'blue' },
              { id: 'olap', x: 8.4, y: 0.8, w: 2.2, d: 5, label: 'OLAP: serves analysts', color: 'purple' },
            ],
            steps: [
              { title: 'Orders are written as rows', text: 'Each checkout inserts one row. Postgres keeps all of an order’s fields together, so “load order 42” is one disk page.', focus: ['app', 'pg'], flows: [{ from: 'app', to: 'pg', label: 'INSERT order' }], badges: [{ node: 'pg', text: '2 ms', tone: 'good' }] },
              { title: 'Why not query prod directly?', text: 'An analyst’s “sum two years of orders” scans every row and every column, fills the buffer cache with cold data, and checkout latency spikes for real customers.', focus: ['an', 'pg', 'app'], flows: [{ from: 'an', to: 'pg', label: 'SUM(...) 2 yrs', color: 'red' }], badges: [{ node: 'pg', text: 'p99 ×10', tone: 'bad' }] },
              { title: 'CDC tails the log', text: 'Instead, Debezium reads the write-ahead log the DB already writes for crash recovery, so it adds almost no load, and publishes each change as an event.', focus: ['pg', 'cdc', 'kafka'], flows: [{ from: 'pg', to: 'cdc', label: 'WAL' }, { from: 'cdc', to: 'kafka', label: 'order.created' }] },
              { title: 'Load into the warehouse', text: 'A loader batches events every few minutes and writes them into columnar, compressed tables. Big batches are what column stores like.', focus: ['kafka', 'wh'], flows: [{ from: 'kafka', to: 'wh', label: 'batch load', speed: 2.2 }], badges: [{ node: 'wh', text: 'columnar', tone: 'info' }] },
              { title: 'Analysts query the copy', text: 'Dashboards hit the warehouse, which reads only the needed columns across hundreds of nodes in parallel. Production never notices.', focus: ['an', 'bi', 'wh'], flows: [{ from: 'an', to: 'bi' }, { from: 'bi', to: 'wh', label: 'SELECT SUM' }], badges: [{ node: 'wh', text: '1B rows · 3 s', tone: 'good' }, { node: 'pg', text: 'unaffected', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Data warehouses** are managed OLAP databases you talk to with SQL. The big three differ mostly in how compute and storage are billed and scaled. All of them separate cheap object storage (where the columnar files live) from compute (the machines that scan them), so you can scale queries without copying data.' },
        {
          type: 'table',
          head: ['Warehouse', 'Model', 'You pay for', 'Notes'],
          rows: [
            ['Snowflake', 'Virtual warehouses (compute clusters) over shared storage', 'Seconds a warehouse runs + storage', 'Runs on AWS/Azure/GCP; easy to give each team its own compute'],
            ['BigQuery', 'Serverless: no clusters to size', 'Bytes scanned per query (or reserved slots)', 'Selecting fewer columns and partition filters directly cut the bill'],
            ['Redshift', 'Clusters of nodes (plus a serverless option)', 'Node hours', 'Tight AWS integration; you tune sort and distribution keys'],
          ],
        },
        { type: 'p', text: '**Star schema** is the classic way to shape warehouse tables. One big **fact table** records events (each sale, each click) as foreign keys plus numbers you can add up. Around it sit small **dimension tables** describing the who/what/when/where (customer, product, date, store). Drawn out, it looks like a star. A **snowflake schema** normalises the dimensions further (product → category → department), saving space but adding joins.' },
        {
          type: 'iso',
          scene: {
            title: 'A star schema answering one question',
            caption: 'Facts are the events you count; dimensions are how you slice them.',
            nodes: [
              { id: 'fact', kind: 'db', x: 4, y: 4, label: 'fact_sales', sub: 'billions of rows', color: 'orange', scale: 1.2, desc: 'One row per sale: `date_id, product_id, store_id, customer_id, qty, amount`. Narrow, huge, append-only.' },
              { id: 'date', kind: 'doc', x: 4, y: 1.4, label: 'dim_date', sub: 'day, week, month', desc: 'One row per calendar day with handy columns like `month`, `is_holiday`, `fiscal_quarter`.' },
              { id: 'prod', kind: 'doc', x: 6.6, y: 4, label: 'dim_product', sub: 'name, brand', desc: 'One row per product with its descriptive attributes.' },
              { id: 'store', kind: 'doc', x: 4, y: 6.6, label: 'dim_store', sub: 'city, region', desc: 'One row per store or sales channel.' },
              { id: 'cust', kind: 'doc', x: 1.4, y: 4, label: 'dim_customer', sub: 'segment, country', desc: 'One row per customer: segment, signup cohort, country.' },
              { id: 'cat', kind: 'doc', x: 8.9, y: 4, label: 'dim_category', sub: 'snowflake', appear: 3, color: 'teal', desc: 'In a snowflake schema the category is split out of dim_product into its own table, so it needs one more join.' },
              { id: 'q', kind: 'monitor', x: 1.0, y: 0.8, label: 'Report', sub: 'revenue/category/mo', desc: 'The BI query: monthly revenue per product category.' },
            ],
            edges: [{ from: 'fact', to: 'date' }, { from: 'fact', to: 'prod' }, { from: 'fact', to: 'store' }, { from: 'fact', to: 'cust' }, { from: 'prod', to: 'cat' }, { from: 'q', to: 'fact', dashed: true }],
            steps: [
              { title: 'The fact table', text: 'Every sale becomes one narrow row of IDs and numbers. This table grows forever and is where almost all the bytes live.', focus: ['fact'], badges: [{ node: 'fact', text: '5B rows', tone: 'info' }] },
              { title: 'Dimensions give context', text: 'Small tables describe the IDs. They change rarely and are cheap to join because they fit in memory.', focus: ['date', 'prod', 'store', 'cust'], badges: [{ node: 'prod', text: '50k rows', tone: 'info' }, { node: 'date', text: '3.6k rows', tone: 'info' }] },
              { title: 'Query: revenue per category per month', text: 'The engine scans only `amount`, `date_id`, `product_id` from the facts, joins to two dimensions and groups. One join hop from the centre to any dimension.', focus: ['q', 'fact', 'date', 'prod'], flows: [{ from: 'q', to: 'fact', label: 'SUM(amount)' }, { from: 'fact', to: 'date', label: 'JOIN' }, { from: 'fact', to: 'prod', label: 'JOIN' }] },
              { title: 'Snowflake variant', text: 'Normalising category out of product removes duplicated text, but the same query now needs a second hop. Most teams prefer the simpler star.', focus: ['fact', 'prod', 'cat'], flows: [{ from: 'fact', to: 'prod', label: 'JOIN' }, { from: 'prod', to: 'cat', label: 'JOIN', color: 'orange' }], badges: [{ node: 'cat', text: '+1 join', tone: 'warn' }] },
              { title: 'Why it is fast', text: 'Columnar storage reads 3 of 12 fact columns, partitions by date skip old months, and tiny dimensions are broadcast to every worker.', focus: ['fact', 'q'], badges: [{ node: 'fact', text: 'reads 3/12 cols', tone: 'good' }, { node: 'q', text: '4 s', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'sql', title: 'a typical star-schema query', code: `
SELECT d.month, p.category, SUM(f.amount) AS revenue
FROM fact_sales f
JOIN dim_date d    ON f.date_id = d.id
JOIN dim_product p ON f.product_id = p.id
WHERE d.year = 2026            -- partition pruning: skip other years
GROUP BY d.month, p.category
ORDER BY d.month;` },
        { type: 'callout', tone: 'key', text: 'Never run heavy analytics on the production OLTP database. Copy the data (CDC or nightly export) into a columnar warehouse and ask your questions there.' },
      ],
    },
    {
      title: 'Data pipelines',
      subtopics: ['Pipeline stages: collect, ingest, store, process, serve', 'Event ingestion at scale', 'ETL vs ELT', 'Airflow / orchestration', 'Cloud big-data pipelines (AWS, Azure, GCP)'],
      blocks: [
        { type: 'p', text: 'A data pipeline is the conveyor belt that moves raw events from where they happen to where they are useful. Almost every pipeline has the same five **stages**: **collect** (apps emit events), **ingest** (a buffer absorbs them reliably, usually Kafka), **store** (land raw data cheaply, usually files in object storage, called a *data lake*), **process** (clean, join, aggregate with Spark or Flink), and **serve** (put results where people or services can query them fast).' },
        {
          type: 'iso',
          scene: {
            title: 'Collect → ingest → store → process → serve',
            caption: 'Each stage decouples the one before it from the one after it.',
            nodes: [
              { id: 'ph', kind: 'phone', x: 0, y: 0.4, label: 'Mobile apps', desc: 'Emit events like `ad_click`, `video_play`, batched on the device and sent every few seconds.' },
              { id: 'web', kind: 'server', x: 0, y: 3, label: 'Web servers', desc: 'Backend services emit server-side events and logs.' },
              { id: 'col', kind: 'gateway', x: 2.4, y: 1.7, label: 'Collector', sub: 'POST /events', desc: 'A thin, stateless HTTP endpoint that validates events and writes them to Kafka. It does no processing so it can scale horizontally.' },
              { id: 'k', kind: 'queue', x: 4.8, y: 1.7, label: 'Kafka', sub: '64 partitions', desc: 'The ingestion buffer. Absorbs spikes, keeps events for days, and lets many consumers read at their own pace.' },
              { id: 'lake', kind: 'bucket', x: 7.2, y: 1.7, label: 'Data lake', sub: 'S3 · Parquet', desc: 'Raw, immutable copy of every event as compressed columnar files, partitioned by date/hour. Cheap and replayable.' },
              { id: 'spark', kind: 'server', x: 9.4, y: 1.7, label: 'Spark job', sub: 'process', color: 'orange', desc: 'Reads a day of raw files, cleans, dedupes, joins and aggregates them.' },
              { id: 'olap', kind: 'db', x: 9.4, y: 4.3, label: 'Serving store', sub: 'warehouse / OLAP', color: 'purple', desc: 'Holds processed tables for dashboards and APIs: Snowflake, BigQuery, ClickHouse, Pinot.' },
              { id: 'dash', kind: 'monitor', x: 7.0, y: 4.5, label: 'Dashboards', desc: 'What business users actually look at.' },
              { id: 'af', kind: 'pipeline', x: 4.6, y: 4.4, label: 'Airflow', sub: 'orchestrator', color: 'teal', desc: 'Schedules jobs, runs them in dependency order, retries failures and alerts when a run is late.' },
            ],
            edges: [{ from: 'ph', to: 'col' }, { from: 'web', to: 'col' }, { from: 'col', to: 'k' }, { from: 'k', to: 'lake' }, { from: 'lake', to: 'spark' }, { from: 'spark', to: 'olap' }, { from: 'dash', to: 'olap' }, { from: 'af', to: 'spark', dashed: true }],
            steps: [
              { title: 'Collect', text: 'Clients and servers emit small JSON/Protobuf events. Phones batch them to save battery and network.', focus: ['ph', 'web', 'col'], flows: [{ from: 'ph', to: 'col', label: 'batch of 50' }, { from: 'web', to: 'col', label: 'event' }] },
              { title: 'Ingest', text: 'The collector writes to Kafka and returns `202` immediately. Kafka spreads load over partitions and absorbs spikes so nothing downstream gets overwhelmed.', focus: ['col', 'k'], flows: [{ from: 'col', to: 'k', label: 'produce' }], badges: [{ node: 'k', text: '1M events/s', tone: 'info' }] },
              { title: 'Store raw', text: 'A sink connector writes events into hourly Parquet files in S3. This raw copy is never edited, so any bug downstream can be fixed by reprocessing.', focus: ['k', 'lake'], flows: [{ from: 'k', to: 'lake', label: 'hourly files', speed: 2.2 }], badges: [{ node: 'lake', text: 'immutable', tone: 'good' }] },
              { title: 'Process on schedule', text: 'At 02:00 Airflow starts the daily Spark job, which reads yesterday’s partition and aggregates it.', focus: ['af', 'spark', 'lake'], flows: [{ from: 'af', to: 'spark', label: 'run 2026-12-11' }, { from: 'lake', to: 'spark', label: 'read' }] },
              { title: 'A task fails', text: 'A worker dies mid-job. Airflow notices the task failed and retries it; downstream tasks wait instead of publishing half a day of data.', focus: ['af', 'spark'], down: ['spark'], badges: [{ node: 'af', text: 'retry 1/3', tone: 'warn' }] },
              { title: 'Serve', text: 'The retry succeeds and writes daily tables to the serving store. Dashboards now show yesterday’s numbers.', focus: ['spark', 'olap', 'dash'], flows: [{ from: 'spark', to: 'olap', label: 'daily_agg' }, { from: 'dash', to: 'olap', label: 'query' }], badges: [{ node: 'olap', text: 'fresh', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Event ingestion at scale** is mostly about never losing events and never letting a spike knock anything over. The usual recipe: clients batch and compress; a stateless collector fleet behind a load balancer validates against a **schema registry** (so a bad deploy cannot poison the pipeline) and writes to Kafka with `acks=all`; partitions are keyed (e.g. by user ID) so one user’s events stay in order; and consumers commit offsets only after processing, so a crash means re-reading, not losing. Expect duplicates and make downstream steps **idempotent** (dedupe on an `event_id`).' },
        {
          type: 'compare',
          items: [
            { title: 'ETL (Extract → Transform → Load)', points: ['Clean and reshape data **before** loading', 'Transform runs in a separate engine (Spark, custom code)', 'Warehouse only ever holds clean data', 'Traditional when warehouse compute was expensive'] },
            { title: 'ELT (Extract → Load → Transform)', points: ['Load raw data **first**, transform with SQL inside the warehouse', 'Tools like dbt manage those SQL models', 'Raw data kept, easy to re-transform later', 'Modern default now warehouse compute is cheap and elastic'] },
          ],
        },
        { type: 'p', text: '**Airflow / orchestration.** Pipelines are many steps with dependencies: “load raw” must finish before “build daily table”, which must finish before “refresh dashboard”. An orchestrator like **Airflow** (or Dagster, Prefect, AWS Step Functions) expresses this as a DAG (directed acyclic graph) in code, runs it on a schedule, retries failures, backfills old dates, and shows you which day’s run is broken. Note that Airflow *triggers* work; the heavy lifting happens in Spark, the warehouse, etc.' },
        { type: 'code', lang: 'python', title: 'an Airflow DAG: three tasks in order', code: `
from airflow import DAG
from airflow.operators.bash import BashOperator
from datetime import datetime

with DAG("daily_ads", start_date=datetime(2026, 1, 1),
         schedule="0 2 * * *", catchup=True) as dag:     # every day at 02:00
    load  = BashOperator(task_id="load_raw",  bash_command="load.sh {{ ds }}", retries=3)
    agg   = BashOperator(task_id="aggregate", bash_command="spark-submit agg.py {{ ds }}")
    check = BashOperator(task_id="dq_check",  bash_command="check_counts.sh {{ ds }}")

    load >> agg >> check    # dependencies; {{ ds }} = the date being processed` },
        {
          type: 'table',
          head: ['Stage', 'AWS', 'Azure', 'GCP'],
          rows: [
            ['Ingest', 'Kinesis, MSK (Kafka)', 'Event Hubs', 'Pub/Sub'],
            ['Store (lake)', 'S3 + Glue catalog', 'Data Lake Storage (ADLS)', 'Cloud Storage'],
            ['Batch process', 'EMR (Spark), Glue jobs', 'Databricks, Synapse Spark', 'Dataproc (Spark)'],
            ['Stream process', 'Managed Flink (Kinesis Analytics)', 'Stream Analytics', 'Dataflow (Apache Beam)'],
            ['Warehouse / serve', 'Redshift, Athena', 'Synapse, Fabric', 'BigQuery'],
            ['Orchestrate', 'MWAA (Airflow), Step Functions', 'Data Factory', 'Cloud Composer (Airflow)'],
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Cloud pipelines are the same five stages with different product names. When reading a design, map each box back to collect / ingest / store / process / serve and the picture becomes familiar.' },
      ],
    },
    {
      title: 'Batch processing',
      subtopics: ['MapReduce', 'Apache Spark'],
      blocks: [
        { type: 'p', text: 'Batch processing means: take a big, **bounded** pile of data (yesterday’s logs), crunch all of it, write the result. It is simple to reason about and easy to rerun, at the cost of freshness (results are hours old). The trick that made it work on thousands of cheap machines is **MapReduce**: split the input, process each piece independently (*map*), group the intermediate results by key across the network (*shuffle*), then combine each group (*reduce*).' },
        {
          type: 'iso',
          scene: {
            title: 'MapReduce word count, and what happens on failure',
            nodes: [
              { id: 'in', kind: 'bucket', x: 0, y: 1.6, label: 'Input files', sub: 'HDFS / S3', desc: 'Huge input split into blocks (e.g. 128 MB each). Each block becomes one map task.' },
              { id: 'm1', kind: 'server', x: 2.6, y: 0.4, label: 'Mapper 1', color: 'blue', desc: 'Reads its split and emits `(word, 1)` for every word. Runs on a machine that already holds that block (data locality).' },
              { id: 'm2', kind: 'server', x: 2.6, y: 4.4, label: 'Mapper 2', color: 'blue', desc: 'Same code, different split. Mappers never talk to each other.' },
              { id: 'r1', kind: 'server', x: 5.6, y: 0.4, label: 'Reducer A–M', color: 'orange', desc: 'Receives every pair whose key hashes to it (here, words A–M) and sums the counts.' },
              { id: 'r2', kind: 'server', x: 5.6, y: 4.2, label: 'Reducer N–Z', color: 'orange', desc: 'Handles the other half of the key space.' },
              { id: 'out', kind: 'bucket', x: 8.2, y: 2, label: 'Output', sub: 'word → count', desc: 'Each reducer writes one output file.' },
              { id: 'm', kind: 'k8s', x: 0, y: 5, label: 'Job master', sub: 'YARN / driver', desc: 'Hands out tasks, tracks progress and reschedules tasks whose machine died.' },
            ],
            edges: [{ from: 'in', to: 'm1' }, { from: 'in', to: 'm2' }, { from: 'm1', to: 'r1' }, { from: 'm1', to: 'r2' }, { from: 'm2', to: 'r1' }, { from: 'm2', to: 'r2' }, { from: 'r1', to: 'out' }, { from: 'r2', to: 'out' }, { from: 'm', to: 'm2', dashed: true }],
            steps: [
              { title: 'Split', text: 'The master splits the input into blocks and assigns each to a mapper, preferring machines that already store that block so data does not cross the network.', focus: ['in', 'm1', 'm2', 'm'], flows: [{ from: 'in', to: 'm1', label: 'split 1' }, { from: 'in', to: 'm2', label: 'split 2' }] },
              { title: 'Map', text: 'Each mapper turns its lines into key-value pairs: `"the cat"` → `(the,1) (cat,1)`. Fully parallel; 1000 mappers is normal.', focus: ['m1', 'm2'], badges: [{ node: 'm1', text: '(cat,1)(the,1)', tone: 'info' }, { node: 'm2', text: '(the,1)(sun,1)', tone: 'info' }] },
              { title: 'Shuffle', text: 'Pairs are partitioned by key and sent to the reducer that owns that key, so all `the` pairs meet on one machine. This network-heavy step is usually the slowest.', focus: ['m1', 'm2', 'r1', 'r2'], flows: [{ from: 'm1', to: 'r1', label: 'cat' }, { from: 'm1', to: 'r2', label: 'the' }, { from: 'm2', to: 'r2', label: 'the, sun' }], badges: [{ node: 'r2', text: 'shuffle', tone: 'warn' }] },
              { title: 'Mapper dies', text: 'Mapper 2’s machine crashes. Because map tasks are deterministic and the input is still on disk, the master simply reruns that split elsewhere.', focus: ['m', 'm2'], down: ['m2'], flows: [{ from: 'm', to: 'm2', label: 'reschedule', color: 'orange' }], badges: [{ node: 'm', text: 'retry task', tone: 'warn' }] },
              { title: 'Reduce', text: 'Each reducer sums its groups and writes the final counts. The answer is identical whether or not a machine failed.', focus: ['r1', 'r2', 'out'], flows: [{ from: 'r1', to: 'out', label: 'cat: 812' }, { from: 'r2', to: 'out', label: 'the: 90k' }], badges: [{ node: 'out', text: 'done', tone: 'good' }] },
              { title: 'Spark: same shape, in memory', text: 'Classic MapReduce writes to disk between every stage. Spark keeps intermediate data in RAM across many chained steps, often 10–100× faster for multi-step jobs.', focus: ['m1', 'r1', 'r2'], badges: [{ node: 'r1', text: 'in RAM', tone: 'good' }, { node: 'r2', text: 'in RAM', tone: 'good' }] },
            ],
          },
        },
        { type: 'p', text: '**Apache Spark** is the modern successor. You describe a chain of transformations on a distributed dataset (a DataFrame); Spark builds a plan (a DAG of stages split at each shuffle), runs it across executors, and recovers lost pieces by recomputing them from their lineage. It also offers SQL, machine learning (MLlib) and a streaming mode, so one engine covers most batch needs.' },
        { type: 'code', lang: 'python', title: 'PySpark: daily clicks per ad (the same idea as map + reduce)', code: `
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("daily_ads").getOrCreate()
clicks = spark.read.parquet("s3://lake/clicks/date=2026-12-11/")   # lazy: nothing runs yet

daily = (clicks
         .filter(F.col("is_bot") == False)        # map-side work
         .groupBy("ad_id")                        # triggers a shuffle by ad_id
         .agg(F.count("*").alias("clicks")))      # reduce-side work

daily.write.mode("overwrite").parquet("s3://warehouse/ad_daily/2026-12-11/")  # runs now` },
        { type: 'callout', tone: 'warn', text: 'The classic Spark incident is **data skew**: one key (a celebrity user, a `null` ID) holds 30% of rows, so one task runs for hours while the other 999 finished. Look for one straggler task in the Spark UI; fix by filtering nulls or “salting” the hot key.' },
      ],
    },
    {
      title: 'Stream processing',
      subtopics: ['Apache Flink', 'Kafka Streams', 'Windowing', 'Watermarks & late data'],
      blocks: [
        { type: 'p', text: 'Stream processing handles **unbounded** data: events keep arriving forever, and you want results within seconds instead of tomorrow (fraud alerts, live ad spend, trending topics). The engine keeps running state (counts, sums, sessions) in memory, updates it per event, and periodically saves that state so a crash does not lose it. The hard problem is time: events arrive late and out of order, so “clicks between 12:00 and 12:01” is not as simple as it sounds.' },
        { type: 'p', text: '**Windowing** chops an infinite stream into finite chunks you can aggregate. **Event time** is when the thing happened (stamped on the phone); **processing time** is when the server saw it. You almost always want event time, which means you need a way to decide when a window is complete. That is the job of a **watermark**: a marker flowing with the data that says “I believe no events older than time T will arrive any more”. When the watermark passes the end of a window, the window fires. Events that arrive after that are **late data**: you either allow a grace period (*allowed lateness*) and emit a correction, or send them to a side output for separate handling.' },
        {
          type: 'iso',
          scene: {
            title: 'Per-minute ad clicks: windows, watermarks and late events',
            caption: 'Event time decides the window; the watermark decides when it is safe to close.',
            nodes: [
              { id: 'ph', kind: 'phone', x: 0, y: 2, label: 'Phones', sub: 't = event time', desc: 'Each click carries the timestamp when the user tapped, not when the server received it. Phones in tunnels send late.' },
              { id: 'k', kind: 'queue', x: 2.4, y: 2, label: 'Kafka', sub: 'clicks topic', desc: 'Durable input. Flink records the offsets it has read as part of each checkpoint.' },
              { id: 'f', kind: 'server', x: 4.8, y: 2, label: 'Flink job', sub: 'keyBy(ad_id)', color: 'orange', desc: 'Long-running job. Routes each click to the task owning that ad and assigns it to a 1-minute tumbling window.' },
              { id: 'st', kind: 'cache', x: 4.8, y: 4.6, label: 'Window state', sub: 'RocksDB', desc: 'Open windows and their running counts, stored locally on each task.' },
              { id: 'sink', kind: 'db', x: 7.4, y: 2, label: 'OLAP store', sub: 'Pinot / Druid', color: 'purple', desc: 'Receives one row per ad per minute; dashboards and billing read from here.' },
              { id: 'side', kind: 'bucket', x: 7.4, y: -0.4, label: 'Late events', sub: 'side output', appear: 4, desc: 'Events that arrive after the window was finalised, kept for a later correction job.' },
              { id: 'cp', kind: 'bucket', x: 7.4, y: 4.6, label: 'Checkpoints', sub: 'S3', desc: 'Periodic snapshots of state + Kafka offsets. On crash, Flink restores the snapshot and replays from those offsets: exactly-once state.' },
            ],
            edges: [{ from: 'ph', to: 'k' }, { from: 'k', to: 'f' }, { from: 'f', to: 'st' }, { from: 'f', to: 'sink' }, { from: 'f', to: 'side', dashed: true }, { from: 'st', to: 'cp', dashed: true }],
            steps: [
              { title: 'Events stream in', text: 'Clicks flow from phones into Kafka, each stamped with its event time.', focus: ['ph', 'k'], flows: [{ from: 'ph', to: 'k', label: 'ad7 @12:00:07' }, { from: 'ph', to: 'k', label: 'ad7 @12:00:41' }] },
              { title: 'Assign to a window', text: 'Flink keys by `ad_id` and drops each click into the tumbling window `[12:00, 12:01)`, incrementing a counter in local state.', focus: ['k', 'f', 'st'], flows: [{ from: 'k', to: 'f' }, { from: 'f', to: 'st', label: 'count++' }], badges: [{ node: 'st', text: 'ad7 [12:00) = 41', tone: 'info' }] },
              { title: 'Out-of-order event', text: 'A click from 12:00:58 arrives at 12:01:03 (slow network). The window is still open because the watermark is only at 12:00:55, so it is counted correctly.', focus: ['ph', 'k', 'f', 'st'], flows: [{ from: 'k', to: 'f', label: '@12:00:58' }], badges: [{ node: 'f', text: 'WM 12:00:55', tone: 'warn' }, { node: 'st', text: 'ad7 = 42', tone: 'info' }] },
              { title: 'Watermark passes → window fires', text: 'The watermark (max event time seen minus 10 s of allowed disorder) reaches 12:01:00. Flink emits the final count and frees the state.', focus: ['f', 'sink'], flows: [{ from: 'f', to: 'sink', label: 'ad7 12:00 → 42', color: 'green' }], badges: [{ node: 'f', text: 'WM 12:01:00', tone: 'good' }] },
              { title: 'Late data', text: 'A phone that was offline sends a click stamped 12:00:30 at 12:04. Its window is closed, so it goes to a side output instead of silently disappearing.', focus: ['ph', 'f', 'side'], flows: [{ from: 'k', to: 'f', label: '@12:00:30', color: 'red' }, { from: 'f', to: 'side', label: 'late' }], badges: [{ node: 'side', text: '0.1% of events', tone: 'warn' }] },
              { title: 'Crash and recover', text: 'Every 30 s Flink snapshots state and Kafka offsets. If a worker dies, it restores the last snapshot and re-reads Kafka from the saved offset, so counts are neither lost nor doubled.', focus: ['st', 'cp', 'k'], flows: [{ from: 'st', to: 'cp', label: 'snapshot' }], badges: [{ node: 'cp', text: 'exactly-once', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'table',
          head: ['Window', 'Shape', 'Example'],
          rows: [
            ['Tumbling', 'Fixed size, no overlap: [12:00,12:01), [12:01,12:02)', 'Clicks per ad per minute'],
            ['Hopping / sliding', 'Fixed size, overlapping: 5-min windows every 1 min', '“Requests in the last 5 minutes”, updated each minute'],
            ['Session', 'Closes after a gap of inactivity', 'One user’s browsing session (ends after 30 min idle)'],
            ['Global + trigger', 'One window, fires on a custom rule', 'Emit every 100 events'],
          ],
        },
        { type: 'code', lang: 'sql', title: 'Flink SQL: watermark + tumbling window', code: `
CREATE TABLE clicks (
  ad_id STRING,
  ts    TIMESTAMP(3),
  WATERMARK FOR ts AS ts - INTERVAL '10' SECOND   -- tolerate 10 s of disorder
) WITH ('connector' = 'kafka', 'topic' = 'clicks', ...);

SELECT ad_id, window_start, COUNT(*) AS clicks
FROM TABLE(TUMBLE(TABLE clicks, DESCRIPTOR(ts), INTERVAL '1' MINUTE))
GROUP BY ad_id, window_start, window_end;` },
        {
          type: 'compare',
          items: [
            { title: 'Apache Flink', points: ['A separate cluster that runs long-lived jobs', 'Rich event-time windows, watermarks, huge state (RocksDB)', 'Reads/writes Kafka, Kinesis, files, databases', 'Pick it for serious, high-volume, stateful streaming'] },
            { title: 'Kafka Streams', points: ['A **Java library** you embed in your own service', 'No extra cluster: scale by running more app instances', 'State in local RocksDB, backed up to Kafka changelog topics', 'Pick it when input and output are both Kafka and the logic fits in a microservice'] },
          ],
        },
        { type: 'callout', tone: 'key', text: 'Always ask “event time or processing time?” and “what happens to late events?”. A dashboard that uses processing time will show a dip every time a mobile network hiccups.' },
      ],
    },
    {
      title: 'Counting & aggregation at scale',
      subtopics: ['Impressions / views counting', 'Hashtag & trend counting', 'Top-K / heavy hitters', 'Approximate algorithms'],
      blocks: [
        { type: 'p', text: 'Counting sounds trivial until it is a billion events a day. **Impressions / views counting** (YouTube views, ad impressions) has three twists. First, a single hot row (`UPDATE videos SET views = views + 1`) becomes a lock bottleneck, so you **pre-aggregate**: count in memory or in a stream job for a few seconds, then write `+5,231` once. Second, the same view may arrive twice (client retries), so you dedupe by event ID within a window. Third, money-related counts (ad billing) must be exact and auditable, so they are usually recomputed by a batch job from the raw log and reconciled with the fast streaming number.' },
        { type: 'code', lang: 'python', title: 'pre-aggregate in memory, flush every few seconds', code: `
from collections import Counter
buffer = Counter()

def on_view(video_id):
    buffer[video_id] += 1                 # cheap, in RAM, no lock on the DB row

def flush():                              # called every 5 s
    for vid, n in buffer.items():
        redis.incrby(f"views:{vid}", n)   # one write per video instead of n
    buffer.clear()` },
        { type: 'p', text: '**Hashtag & trend counting** adds time: a trend is not “most used ever” but “used much more in the last hour than usual”. Systems count per hashtag per small window (say, 1 minute) in a stream job, keep a rolling sum over the last N windows, and compare against a baseline (yesterday at the same hour) to find spikes. The tricky part is that there are hundreds of millions of distinct hashtags, so you cannot keep an exact counter for each in memory.' },
        { type: 'p', text: '**Top-K / heavy hitters** means “which K items occur most often?”. Exact answers need a counter per distinct item. The streaming answer combines a **count-min sketch** (estimate any item’s count in fixed memory) with a **min-heap** of size K (keep only current leaders).' },
        {
          type: 'iso',
          scene: {
            title: 'Trending hashtags with a count-min sketch + heap',
            caption: 'Fixed memory regardless of how many distinct hashtags exist.',
            nodes: [
              { id: 'k', kind: 'queue', x: 0, y: 2, label: 'Kafka', sub: 'post events', desc: 'Every new post publishes its hashtags here.' },
              { id: 'agg', kind: 'server', x: 2.6, y: 2, label: 'Aggregator', sub: 'per minute', desc: 'Stream worker; one per partition. Updates the sketch and heap for each hashtag it sees.' },
              { id: 'cms', kind: 'box', x: 5.2, y: 0.4, label: 'Count-min', sub: '4 rows × 1M cells', color: 'teal', desc: 'A small 2D array of counters. Each row has its own hash function; an item increments one cell per row.' },
              { id: 'heap', kind: 'box', x: 5.2, y: 4, label: 'Top-K heap', sub: 'K = 10', color: 'orange', desc: 'A min-heap holding the 10 biggest estimates. The smallest of the 10 sits on top, so checking “does this beat the weakest leader?” is O(1).' },
              { id: 'r', kind: 'cache', x: 7.8, y: 2, label: 'Trending store', sub: 'Redis ZSET', desc: 'Merged top-K per region per window, ready to serve.' },
              { id: 'u', kind: 'phone', x: 10, y: 2, label: 'App', sub: 'GET /trending', desc: 'Reads the precomputed list; never triggers counting.' },
            ],
            edges: [{ from: 'k', to: 'agg' }, { from: 'agg', to: 'cms' }, { from: 'agg', to: 'heap' }, { from: 'heap', to: 'r' }, { from: 'u', to: 'r' }],
            steps: [
              { title: 'A flood of hashtags', text: 'Thousands of posts per second, hundreds of millions of distinct tags. An exact hash map of all of them would need tens of GB per worker.', focus: ['k', 'agg'], flows: [{ from: 'k', to: 'agg', label: '#worldcup' }, { from: 'k', to: 'agg', label: '#cats' }], badges: [{ node: 'agg', text: 'exact = 40 GB', tone: 'bad' }] },
              { title: 'Increment the sketch', text: 'The tag is hashed by 4 hash functions; each picks one cell in its row and adds 1. Memory stays fixed no matter how many tags exist.', focus: ['agg', 'cms'], flows: [{ from: 'agg', to: 'cms', label: 'h1..h4 +1' }], badges: [{ node: 'cms', text: '16 MB fixed', tone: 'good' }] },
              { title: 'Estimate = minimum', text: 'Other tags may collide into the same cells and inflate them, but never in all four rows equally. Taking the **minimum** of the 4 cells gives a count that can over-estimate slightly and never under-estimates.', focus: ['agg', 'cms'], flows: [{ from: 'cms', to: 'agg', label: 'min = 10,412' }], badges: [{ node: 'cms', text: 'true 10,400', tone: 'info' }] },
              { title: 'Update the leaders', text: 'If the estimate beats the smallest item in the heap, replace it. Only K items are ever tracked exactly.', focus: ['agg', 'heap'], flows: [{ from: 'agg', to: 'heap', label: 'push #worldcup' }], badges: [{ node: 'heap', text: 'evict #monday', tone: 'warn' }] },
              { title: 'Publish each window', text: 'Every minute each worker sends its top-K; a merger combines them per region into a Redis sorted set.', focus: ['heap', 'r'], flows: [{ from: 'heap', to: 'r', label: 'ZADD top10' }] },
              { title: 'Serve instantly', text: 'The app just reads the precomputed list. Exact counts, if needed for billing, are recomputed later in batch from the raw log.', focus: ['u', 'r'], flows: [{ from: 'u', to: 'r', label: 'ZREVRANGE' }], badges: [{ node: 'r', text: '< 1 ms', tone: 'good' }] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'count-min sketch in 12 lines', code: `
import mmh3   # fast hash

class CountMin:
    def __init__(self, width=1_000_000, depth=4):
        self.w, self.d = width, depth
        self.t = [[0] * width for _ in range(depth)]

    def add(self, item, n=1):
        for row in range(self.d):                       # one cell per row
            self.t[row][mmh3.hash(item, row) % self.w] += n

    def estimate(self, item):                           # collisions only ever ADD,
        return min(self.t[row][mmh3.hash(item, row) % self.w]   # so min is closest
                   for row in range(self.d))` },
        { type: 'p', text: '**Approximate algorithms** (also called *sketches* or *probabilistic data structures*) trade a small, bounded error for enormous savings in memory and the ability to **merge** results from many machines. That merge property is what makes them fit distributed systems: each worker builds its own sketch, and you add them together.' },
        {
          type: 'table',
          head: ['Structure', 'Answers', 'Memory', 'Error'],
          rows: [
            ['HyperLogLog', '“How many **distinct** users?”', '~12 KB for billions', '~0.8% (Redis `PFCOUNT`)'],
            ['Count-min sketch', '“How often did X occur?”', 'Fixed (MBs)', 'Over-counts slightly, never under'],
            ['Bloom filter', '“Have I seen X before?”', '~10 bits per item', 'False positives, no false negatives'],
            ['t-digest / KLL', '“What is the p99 latency?”', 'KBs', 'Small rank error, best at the tails'],
            ['Space-Saving / Misra-Gries', '“Top-K items”', 'O(K)', 'Guaranteed to contain true heavy hitters'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'Use approximate counts for things humans glance at (view counts, trends, unique visitors, dashboards). Use exact, batch-reconciled counts for anything that moves money.' },
      ],
    },
    {
      title: 'Architectures',
      optional: true,
      subtopics: ['Lambda architecture', 'Kappa architecture', 'Data mesh'],
      blocks: [
        { type: 'p', text: 'Once you have both batch and streaming, you need an overall shape. **Lambda architecture** runs both in parallel: a batch layer recomputes accurate results from all raw data, a speed layer covers the last few hours with fast approximate results, and a serving layer merges the two. **Kappa architecture** argues that a good stream processor plus a replayable log makes the batch layer unnecessary: everything is a stream, and “reprocessing” means replaying the log through a new version of the job.' },
        {
          type: 'iso',
          scene: {
            title: 'Lambda (two paths) vs Kappa (one path + replay)',
            nodes: [
              { id: 'k', kind: 'queue', x: 0, y: 3, label: 'Kafka', sub: 'event log', desc: 'All raw events. In Kappa it keeps a long retention (weeks, or forever with tiered storage) so it can be replayed.' },
              { id: 'lake', kind: 'bucket', x: 2.6, y: 0.8, label: 'Master data', sub: 'S3 raw', vanish: 4, desc: 'Lambda’s immutable store of every event, the source for batch recomputation.' },
              { id: 'sp', kind: 'server', x: 5.2, y: 0.8, label: 'Batch layer', sub: 'Spark nightly', color: 'orange', vanish: 4, desc: 'Recomputes complete, exact views from all history every night.' },
              { id: 'bv', kind: 'db', x: 7.8, y: 0.8, label: 'Batch view', sub: 'exact, 1 day old', vanish: 4, desc: 'Accurate results up to last night.' },
              { id: 'fl', kind: 'server', x: 4, y: 4.2, label: 'Speed layer', sub: 'Flink', color: 'teal', desc: 'Processes events as they arrive. In Kappa this is the only processing layer.' },
              { id: 'rv', kind: 'cache', x: 7, y: 4.4, label: 'Realtime view', sub: 'last few hours', desc: 'Fresh results that cover the gap since the last batch run.' },
              { id: 'srv', kind: 'gateway', x: 9.6, y: 3.4, label: 'Serving layer', sub: 'query API', desc: 'Answers queries. In Lambda it merges batch + realtime views; in Kappa it reads one table.' },
              { id: 'fl2', kind: 'server', x: 4, y: 6.6, label: 'Flink job v2', sub: 'replaying', color: 'purple', appear: 5, desc: 'New version of the logic, started from offset 0. When it catches up, traffic switches to its output and v1 is retired.' },
            ],
            edges: [{ from: 'k', to: 'lake' }, { from: 'lake', to: 'sp' }, { from: 'sp', to: 'bv' }, { from: 'bv', to: 'srv' }, { from: 'k', to: 'fl' }, { from: 'fl', to: 'rv' }, { from: 'rv', to: 'srv' }, { from: 'k', to: 'fl2' }, { from: 'fl2', to: 'rv' }],
            steps: [
              { title: 'Lambda: one log, two paths', text: 'Every event is written to the raw store for batch **and** fed to the stream processor.', flows: [{ from: 'k', to: 'lake' }, { from: 'k', to: 'fl' }] },
              { title: 'Batch layer', text: 'Nightly, Spark recomputes everything from raw data. Slow but exact, and any bug is fixed by simply rerunning.', focus: ['lake', 'sp', 'bv'], flows: [{ from: 'lake', to: 'sp', label: 'all history' }, { from: 'sp', to: 'bv', label: 'exact' }], badges: [{ node: 'bv', text: '24 h stale', tone: 'warn' }] },
              { title: 'Speed layer', text: 'Flink covers the hours since the last batch run with fast, possibly approximate numbers.', focus: ['k', 'fl', 'rv'], flows: [{ from: 'fl', to: 'rv', label: 'seconds old' }] },
              { title: 'Serving merges, at a price', text: 'Queries combine both views. The catch: the same business logic is written twice (Spark and Flink) and the two drift apart.', focus: ['bv', 'rv', 'srv'], flows: [{ from: 'bv', to: 'srv' }, { from: 'rv', to: 'srv' }], badges: [{ node: 'srv', text: '2 codebases', tone: 'bad' }] },
              { title: 'Kappa: drop the batch layer', text: 'With a replayable log and an exactly-once stream engine, one Flink job produces the only view. One codebase.', focus: ['k', 'fl', 'rv', 'srv'], flows: [{ from: 'k', to: 'fl' }, { from: 'fl', to: 'rv' }, { from: 'rv', to: 'srv' }], badges: [{ node: 'srv', text: '1 codebase', tone: 'good' }] },
              { title: 'Reprocess by replay', text: 'Need to fix a bug? Start v2 of the job reading Kafka from offset 0 into a new table, let it catch up, then switch reads over.', focus: ['k', 'fl2', 'rv'], flows: [{ from: 'k', to: 'fl2', label: 'replay from 0', speed: 0.9 }, { from: 'fl2', to: 'rv', label: 'v2 table' }], badges: [{ node: 'fl2', text: 'catching up', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Data mesh** is an organisational idea rather than a technology. Instead of one central data team owning a giant warehouse that everyone waits on, each domain team (payments, search, ads) owns and publishes its data as a **product**: documented, versioned, with quality guarantees, like an API. A central platform team provides the self-serve tooling (storage, catalog, access control), and **federated governance** sets shared rules (naming, privacy, IDs) so products can be joined.' },
        {
          type: 'list',
          items: [
            '**Domain ownership**: the team that produces the data owns its analytical version too.',
            '**Data as a product**: has an owner, a schema contract, an SLA and docs.',
            '**Self-serve platform**: teams can publish datasets without filing tickets.',
            '**Federated governance**: global standards, enforced automatically where possible.',
          ],
        },
        { type: 'callout', tone: 'tip', text: 'Most companies today land on a pragmatic mix: a lakehouse (Delta Lake / Iceberg tables on S3) that both Spark batch and Flink streaming read and write, which blurs the Lambda/Kappa line.' },
      ],
    },
  ],
  sde: [
    'When analytics or reporting requests land on your service, push back on querying the prod OLTP DB; propose a CDC feed (Debezium → Kafka) or nightly export into the warehouse instead.',
    'Design your service’s events well: include a unique `event_id`, an event-time timestamp, a schema version, and register the schema, so data teams can dedupe, window and evolve them.',
    'When a dashboard number looks wrong, trace it stage by stage (collect → ingest → store → process → serve) and check for late data, duplicates and timezone/event-time bugs before blaming the source.',
    'For counters on hot rows (likes, views), pre-aggregate in memory or Redis and flush in batches rather than `UPDATE ... SET n = n + 1` per request.',
    'Reach for HyperLogLog (`PFADD`/`PFCOUNT`) for unique counts and a sorted set for leaderboards before building heavy exact pipelines.',
    'In design docs that mention Spark/Flink, ask: what is the key (skew?), event or processing time, how late data is handled, and how we reprocess after a bug.',
    'Read Airflow DAGs and Spark UI when on call for data jobs: find the failed task, check for a skewed straggler, then retry or backfill the affected date.',
  ],
  project: 'Design an ad-click aggregation pipeline (Kafka → Flink → OLAP store) with per-minute counts.',
  tools: 'Spark, Flink, Airflow',
};

export default chapter;
