import type { Chapter } from '../../types';

const chapter: Chapter = {
  slug: 'storage',
  track: 'sd',
  order: 8,
  title: 'Storage systems',
  why: 'Where files, blobs and big data live.',
  level: 'Intermediate',
  duration: '1 week',
  tldr:
    'Databases hold structured records; everything else (photos, videos, backups, logs, ML datasets) lives in **storage systems**. There are three kinds: **block** (a raw disk for one machine), **file** (a shared folder tree) and **object** (a giant HTTP key → blob store like S3). This chapter shows how blob stores split, protect and deduplicate data, how apps upload media at scale without touching the bytes, and how big-data systems (HDFS, data lakes) build on top.',
  analogy:
    'Block storage is your own hard drive. File storage is the office shared drive. Object storage is a huge warehouse with a coat-check counter: hand over a box, get a ticket (the key), and come back with the ticket to get it; you never see the shelves.',
  topics: [
    {
      title: 'Storage types',
      subtopics: ['Block storage', 'File storage (NFS)', 'Object storage (S3) and its use cases'],
      blocks: [
        { type: 'p', text: '**Block storage** exposes a raw disk made of fixed-size blocks. The operating system puts a filesystem (ext4, XFS) on it and reads or writes any block in place. It is fast and low-latency, so databases and VM boot disks live on it. Usually only **one machine** mounts it at a time. Examples: AWS EBS, GCP Persistent Disk, a local NVMe SSD, a SAN volume.' },
        { type: 'p', text: '**File storage** is a shared filesystem served over the network: folders, files, permissions, POSIX operations (`open`, `seek`, `rename`). Many machines mount the same tree at once via **NFS** (Linux) or SMB (Windows). Great for legacy apps and shared home directories; harder to scale to billions of files because the directory tree and locking need coordination. Examples: AWS EFS, Google Filestore, NetApp.' },
        { type: 'p', text: '**Object storage** stores whole **objects** (bytes + metadata) in a flat namespace of **buckets** and **keys**, accessed over HTTP: `PUT`, `GET`, `DELETE`, `LIST`. You cannot edit the middle of an object; you replace it. In exchange it is effectively infinite, very cheap, extremely durable (S3 is designed for 11 nines) and reachable from anywhere. Use cases: user uploads, images and video, static websites, backups and snapshots, logs, data lakes, ML training data, build artifacts.' },
        {
          type: 'iso',
          scene: {
            title: 'Block vs file vs object, side by side',
            nodes: [
              { id: 'vm1', kind: 'server', x: 0, y: 1, label: 'DB server', desc: 'Runs Postgres. Needs fast random reads and writes of small blocks.' },
              { id: 'ebs', kind: 'disk', x: 3, y: 1, label: 'EBS volume', sub: 'block, 1 VM', color: 'blue', desc: 'A network block device attached to exactly one VM. The VM formats it with ext4 and treats it like a local disk.' },
              { id: 'vm2', kind: 'server', x: 0, y: 4.2, label: 'Web 1', desc: 'Legacy app that reads shared templates from a directory.' },
              { id: 'vm3', kind: 'server', x: 0, y: 7.2, label: 'Web 2', desc: 'Second copy of the legacy app, mounting the same directory.' },
              { id: 'nfs', kind: 'box', x: 3.2, y: 5.7, label: 'NFS share', sub: 'file, shared', color: 'orange', desc: 'A network filesystem (e.g. EFS). Both servers see the same `/mnt/shared` tree with POSIX semantics.' },
              { id: 's3', kind: 'bucket', x: 7, y: 3.4, label: 'S3 bucket', sub: 'object, via HTTPS', color: 'green', desc: 'Flat key → object store. Any service or browser with permission can PUT/GET over HTTPS.' },
              { id: 'svc', kind: 'server', x: 9.6, y: 1.2, label: 'Any service', desc: 'A backup job, a Lambda, or a Spark cluster in another region: all speak the same HTTP API.' },
              { id: 'br', kind: 'browser', x: 9.6, y: 6, label: 'Browser', desc: 'Can download an object directly with a URL (public or pre-signed).' },
            ],
            edges: [{ from: 'vm1', to: 'ebs' }, { from: 'vm2', to: 'nfs' }, { from: 'vm3', to: 'nfs' }, { from: 'svc', to: 's3' }, { from: 'br', to: 's3' }],
            steps: [
              { title: 'Block: a raw disk', text: 'The DB server writes 8 KB pages to block 1,048,576 directly. Low latency, high IOPS, but only this one machine can mount the volume.', flows: [{ from: 'vm1', to: 'ebs', label: 'write block' }], focus: ['vm1', 'ebs'], badges: [{ node: 'ebs', text: '~1 ms, 16k IOPS', tone: 'good' }] },
              { title: 'File: a shared folder', text: 'Two web servers mount the same NFS share and read `/mnt/shared/header.html`. Locks and renames work across machines.', flows: [{ from: 'vm2', to: 'nfs', label: 'open()' }, { from: 'vm3', to: 'nfs', label: 'open()' }], focus: ['vm2', 'vm3', 'nfs'] },
              { title: 'Object: HTTP by key', text: 'A service stores a backup with `PUT s3://backups/2026-05-01.tar.gz`. No mounting, no directories: just a key.', flows: [{ from: 'svc', to: 's3', label: 'PUT key' }], focus: ['svc', 's3'] },
              { title: 'Object: served to anyone', text: 'A browser downloads an image straight from the bucket (or its CDN). Your servers are not involved at all.', flows: [{ from: 's3', to: 'br', label: 'GET img' }], focus: ['s3', 'br'], badges: [{ node: 's3', text: '11 nines durable', tone: 'good' }] },
              { title: 'Pick by access pattern', text: 'Random small writes from one machine → block. Shared POSIX files → file. Whole files written once, read many times, from anywhere → object.', focus: ['ebs', 'nfs', 's3'] },
            ],
          },
        },
        {
          type: 'table',
          head: ['', 'Block', 'File (NFS)', 'Object (S3)'],
          rows: [
            ['Access', 'Raw blocks via OS', 'POSIX paths over network', 'HTTP API by key'],
            ['Shared by', 'One machine', 'Many machines', 'Everyone with permission'],
            ['Edit in place', 'Yes', 'Yes', 'No: replace whole object'],
            ['Latency', 'Sub-ms to ms', 'ms', 'Tens of ms'],
            ['Scale / cost', 'TBs, $$', 'TBs–PBs, $$$', 'Unlimited, $'],
            ['Typical use', 'DB data, boot disks', 'Shared config, legacy apps, home dirs', 'Media, backups, logs, data lakes'],
          ],
        },
        { type: 'callout', tone: 'key', text: 'For anything users upload or anything big, default to object storage and keep only metadata in your database.' },
      ],
    },
    {
      title: 'Blob storage design',
      subtopics: ['Chunking', 'Metadata vs data separation', 'Multipart & resumable uploads', 'Pre-signed URLs', 'Public vs private objects'],
      blocks: [
        { type: 'p', text: 'A blob (binary large object) store such as S3 is internally two systems. **Metadata vs data separation**: a small, fast, strongly consistent **metadata store** records “key → size, owner, checksum, where the pieces live”, while a huge, cheap **data store** holds the bytes. The same split belongs in your app: the bytes go to object storage, and a row in your database (`photos(id, owner_id, s3_key, size, status)`) is what you query.' },
        { type: 'p', text: '**Chunking** splits large files into fixed-size pieces (e.g. 4–8 MB). Each chunk can be stored on a different disk, uploaded in parallel, retried on its own, checksummed separately, and deduplicated. A 2 GB video becomes ~250 independent pieces instead of one fragile transfer.' },
        { type: 'p', text: '**Multipart & resumable uploads** use chunking on the client side. The client starts an upload, sends parts in parallel, and finishes with a “complete” call listing the parts. If the connection drops at part 23 of 40, it asks which parts arrived and resends only the missing ones. (tus.io and Google’s resumable upload protocol do the same with byte offsets.)' },
        { type: 'p', text: 'A **pre-signed URL** is a normal object URL plus a signature and an expiry, generated by your server using its credentials: “whoever holds this link may `PUT` to `uploads/77.jpg` for the next 15 minutes”. Clients upload and download directly to the bucket, so your API servers never carry the bytes, while the bucket stays private.' },
        {
          type: 'iso',
          scene: {
            title: 'A resumable upload with pre-signed URLs',
            nodes: [
              { id: 'c', kind: 'phone', x: 0, y: 3.6, label: 'Mobile app', desc: 'Uploading a 200 MB video on a flaky mobile connection.' },
              { id: 'api', kind: 'server', x: 3, y: 1.2, label: 'Upload API', desc: 'Authorises the user, creates the multipart upload, and signs URLs. Never touches the video bytes.' },
              { id: 'meta', kind: 'db', x: 6.4, y: 0.4, label: 'Metadata DB', sub: 'files table', color: 'blue', desc: '`files(id, owner, key, size, sha256, status)`: what the app queries.' },
              { id: 'b', kind: 'bucket', x: 6.6, y: 5, label: 'Object store', sub: 'private bucket', color: 'green', desc: 'Stores the parts and assembles them into one object on completion.' },
              { id: 'cdn', kind: 'cdn', x: 9.6, y: 3, label: 'CDN', sub: 'public assets', appear: 5, desc: 'For public objects, a CDN caches them near users.' },
            ],
            edges: [{ from: 'c', to: 'api' }, { from: 'api', to: 'meta' }, { from: 'c', to: 'b' }, { from: 'api', to: 'b', dashed: true }, { from: 'b', to: 'cdn' }],
            steps: [
              { title: 'Ask to upload', text: 'The app says “I want to upload a 200 MB video”. The API checks quota, starts a multipart upload and records a `pending` row.', flows: [{ from: 'c', to: 'api', label: 'POST /uploads' }, { from: 'api', to: 'meta', label: 'status=pending' }], focus: ['c', 'api', 'meta'] },
              { title: 'Get pre-signed part URLs', text: 'The API returns 40 signed URLs, one per 5 MB part, each valid for 15 minutes and only for that exact key.', flows: [{ from: 'api', to: 'c', label: '40 signed URLs' }], focus: ['c', 'api'], badges: [{ node: 'api', text: 'no bytes here', tone: 'good' }] },
              { title: 'Parallel part upload', text: 'The app uploads 4 parts at a time straight to the bucket. Each part has its own checksum.', flows: [{ from: 'c', to: 'b', label: 'PUT part n' }, { from: 'c', to: 'b', label: 'PUT part n+1' }], focus: ['c', 'b'] },
              { title: 'Connection drops: resume', text: 'The train enters a tunnel at part 23. When back online the app lists uploaded parts and sends only 23–40. Nothing is restarted.', flows: [{ from: 'c', to: 'b', label: 'resume 23..40', color: 'yellow' }], badges: [{ node: 'b', text: '22/40 parts', tone: 'warn' }] },
              { title: 'Complete and record', text: 'The app calls Complete; the bucket stitches the parts into one object. The API verifies size/checksum and marks the file `ready`.', flows: [{ from: 'c', to: 'b', label: 'Complete' }, { from: 'api', to: 'meta', label: 'status=ready', color: 'green' }], badges: [{ node: 'meta', text: 'ready', tone: 'good' }] },
              { title: 'Private vs public download', text: 'Private video: the API checks permissions and returns a short-lived pre-signed GET. Public thumbnail: served through the CDN with long caching.', flows: [{ from: 'b', to: 'cdn', label: 'public' }, { from: 'api', to: 'c', label: 'signed GET' }], focus: ['api', 'c', 'b', 'cdn'] },
            ],
          },
        },
        { type: 'code', lang: 'python', title: 'pre-signed URLs with boto3', code: `
import boto3
s3 = boto3.client("s3")

# Upload: let the client PUT one specific key for 15 minutes
put_url = s3.generate_presigned_url(
    "put_object",
    Params={"Bucket": "user-uploads", "Key": f"u/{user_id}/{file_id}.jpg",
            "ContentType": "image/jpeg"},
    ExpiresIn=900,
)

# Download a PRIVATE object: only after your own permission check
get_url = s3.generate_presigned_url(
    "get_object", Params={"Bucket": "user-uploads", "Key": key}, ExpiresIn=300)` },
        {
          type: 'compare',
          items: [
            { title: 'Public objects', points: ['Readable by anyone with the URL', 'Product images, avatars, static site assets', 'Serve via CDN with long cache headers', 'Use unguessable keys if mildly sensitive'] },
            { title: 'Private objects (default)', points: ['Block public access on the bucket', 'Invoices, ID scans, private videos', 'Access only via your API: pre-signed URLs or signed CDN cookies', 'Short expiry, check permission each time'] },
          ],
        },
        { type: 'callout', tone: 'warn', text: 'Accidentally public buckets are one of the most common data leaks. Turn on account-level “block public access” and make public-ness an explicit, reviewed exception (a separate bucket behind a CDN).' },
      ],
    },
    {
      title: 'Durability',
      subtopics: ['Replication', 'Erasure coding', 'Checksums'],
      blocks: [
        { type: 'p', text: '**Durability** is the probability that data you stored is still there and correct later. Disks fail all the time at scale (a few percent per year), whole racks lose power, and bits silently flip. Storage systems survive this with redundancy plus constant verification.' },
        { type: 'p', text: '**Replication** keeps full copies on different disks, racks or availability zones, typically 3. Simple and fast to read and repair, but 3× the storage cost. **Erasure coding** splits data into *k* data chunks and computes *m* parity chunks (Reed-Solomon maths) so that **any k of the k+m chunks** rebuild the original. With 4+2, you store 1.5× the data and survive any two lost chunks; 3× replication also survives only two losses but costs twice as much.' },
        {
          type: 'iso',
          scene: {
            title: 'Erasure coding (4 data + 2 parity) across three AZs',
            caption: 'Any 4 of the 6 chunks are enough to rebuild the object.',
            nodes: [
              { id: 'api', kind: 'server', x: 0.8, y: 3.6, label: 'Storage node', sub: 'encoder', desc: 'Receives the object, splits and encodes it, and decides where each chunk goes.' },
              { id: 'd1', kind: 'disk', x: 4, y: 0.6, label: 'Disk 1', sub: 'data 1', color: 'blue', desc: 'Holds data chunk 1.' },
              { id: 'd2', kind: 'disk', x: 6.6, y: 0.6, label: 'Disk 2', sub: 'data 2', color: 'blue', desc: 'Holds data chunk 2.' },
              { id: 'd3', kind: 'disk', x: 4, y: 3.6, label: 'Disk 3', sub: 'data 3', color: 'blue', desc: 'Holds data chunk 3. Will suffer silent corruption.' },
              { id: 'd4', kind: 'disk', x: 6.6, y: 3.6, label: 'Disk 4', sub: 'data 4', color: 'blue', desc: 'Holds data chunk 4.' },
              { id: 'd5', kind: 'disk', x: 4, y: 6.6, label: 'Disk 5', sub: 'parity 1', color: 'purple', desc: 'Holds parity chunk 1, computed from the 4 data chunks.' },
              { id: 'd6', kind: 'disk', x: 6.6, y: 6.6, label: 'Disk 6', sub: 'parity 2', color: 'purple', desc: 'Holds parity chunk 2.' },
              { id: 'd7', kind: 'disk', x: 9.2, y: 3.6, label: 'Spare disk', sub: 'rebuilt chunk', color: 'green', appear: 5, desc: 'Receives the re-computed chunk so the object is back to full redundancy.' },
            ],
            zones: [
              { id: 'za', x: 3, y: -0.4, w: 4.6, d: 2, label: 'AZ a', color: 'slate' },
              { id: 'zb', x: 3, y: 2.6, w: 7.2, d: 2, label: 'AZ b', color: 'slate' },
              { id: 'zc', x: 3, y: 5.6, w: 4.6, d: 2, label: 'AZ c', color: 'slate' },
            ],
            edges: [{ from: 'api', to: 'd1' }, { from: 'api', to: 'd2' }, { from: 'api', to: 'd3' }, { from: 'api', to: 'd4' }, { from: 'api', to: 'd5' }, { from: 'api', to: 'd6' }, { from: 'd4', to: 'd7' }],
            steps: [
              { title: 'An object arrives', text: 'A 4 MB object is PUT. Storing 3 full copies would use 12 MB.', focus: ['api'], badges: [{ node: 'api', text: '4 MB in', tone: 'info' }] },
              { title: 'Split and encode', text: 'The node splits it into 4 × 1 MB data chunks and computes 2 × 1 MB parity chunks. Total stored: 6 MB (1.5×).', focus: ['api'], badges: [{ node: 'api', text: 'RS(4,2) → 6 MB', tone: 'good' }] },
              { title: 'Spread across failure domains', text: 'Two chunks per AZ, each on a different disk, so no single disk, rack or AZ holds more than two.', flows: [{ from: 'api', to: 'd1' }, { from: 'api', to: 'd2' }, { from: 'api', to: 'd3' }, { from: 'api', to: 'd4' }, { from: 'api', to: 'd5' }, { from: 'api', to: 'd6' }] },
              { title: 'Lose an entire AZ', text: 'AZ c goes dark, taking both parity chunks. Reads still work: chunks 1–4 are enough. Lose any two chunks and the object survives.', down: ['d5', 'd6'], flows: [{ from: 'd1', to: 'api' }, { from: 'd2', to: 'api' }, { from: 'd3', to: 'api' }, { from: 'd4', to: 'api' }], badges: [{ node: 'api', text: '4 of 6: OK', tone: 'good' }] },
              { title: 'Checksums catch bit rot', text: 'AZ c is back. A background scrubber re-reads every chunk and compares it to its stored checksum. Disk 3’s chunk no longer matches: a silent bit flip.', badges: [{ node: 'd3', text: 'CRC mismatch', tone: 'bad' }], focus: ['d3'], down: ['d3'] },
              { title: 'Repair', text: 'The corrupt chunk is treated as lost and recomputed from any 4 healthy chunks onto a spare disk. Back to full redundancy, no human involved.', down: ['d3'], flows: [{ from: 'd4', to: 'd7', label: 'rebuild', color: 'green' }, { from: 'd2', to: 'd7', color: 'green' }], badges: [{ node: 'd7', text: 'chunk 3 rebuilt', tone: 'good' }] },
            ],
          },
        },
        {
          type: 'compare',
          items: [
            { title: '3× replication', points: ['Storage overhead 200%', 'Read from any one copy: fast', 'Repair = copy one chunk', 'Best for hot, small, latency-sensitive data'] },
            { title: 'Erasure coding (e.g. 10+4)', points: ['Storage overhead 40%', 'Reads may need several chunks + decoding CPU', 'Repair reads k chunks: more network', 'Best for large, cooler data (S3, HDFS EC, Ceph)'] },
          ],
        },
        { type: 'p', text: '**Checksums** are short fingerprints (CRC32C, MD5, SHA-256) of each chunk. They are computed when data is written, verified on every read, on every network hop, and by background scrubbing. Without them, a flipped bit is returned to users as valid data. S3 lets clients send a checksum with the upload so corruption between your server and S3 is caught too.' },
        { type: 'code', lang: 'bash', title: 'end-to-end integrity check on upload', code: `
# Client computes the checksum; S3 rejects the PUT if the bytes it received don't match
aws s3api put-object --bucket backups --key db.tar.gz --body db.tar.gz \\
    --checksum-algorithm SHA256` },
      ],
    },
    {
      title: 'Deduplication & lifecycle',
      subtopics: ['Content-addressable storage', 'Tiered storage (hot, warm, cold)', 'Retention & TTL'],
      blocks: [
        { type: 'p', text: '**Content-addressable storage (CAS)** names each chunk by the hash of its contents instead of by a file name. Two identical chunks get the same hash, so they are stored once. This is how Git stores objects, how Docker image layers are shared, and how Dropbox avoids re-uploading a file someone already has. Each stored chunk keeps a **reference count**; it is deleted only when no file points to it.' },
        {
          type: 'iso',
          scene: {
            title: 'Content-addressable dedup: upload once, reference many times',
            nodes: [
              { id: 'u1', kind: 'user', x: 0, y: 1.4, label: 'Ann', sub: 'uploads cat.mp4', desc: 'First user to upload this exact file.' },
              { id: 'u2', kind: 'user', x: 0, y: 6, label: 'Ben', sub: 'same cat.mp4', desc: 'Uploads a byte-identical copy a day later.' },
              { id: 'h', kind: 'code', x: 3, y: 3.7, label: 'Chunk + hash', sub: 'SHA-256 per 4 MB', desc: 'Client-side code splits the file into chunks and hashes each one before uploading anything.' },
              { id: 'idx', kind: 'db', x: 6.4, y: 1.4, label: 'Chunk index', sub: 'hash → refcount', color: 'blue', desc: 'Maps each chunk hash to where it is stored and how many files reference it. Files are lists of hashes.' },
              { id: 'st', kind: 'bucket', x: 6.4, y: 6, label: 'Chunk store', sub: 'key = hash', color: 'green', desc: 'Object store where each chunk is saved under its own hash, e.g. `chunks/9f86d0…`.' },
            ],
            edges: [{ from: 'u1', to: 'h' }, { from: 'u2', to: 'h' }, { from: 'h', to: 'idx' }, { from: 'h', to: 'st' }],
            steps: [
              { title: 'Hash before upload', text: 'Ann’s client splits the 40 MB video into 10 chunks and hashes each. The file is now “a list of 10 hashes”.', flows: [{ from: 'u1', to: 'h', label: 'cat.mp4' }], focus: ['u1', 'h'] },
              { title: 'Unknown hashes → upload', text: 'The index has never seen these hashes, so all 10 chunks are uploaded and recorded with refcount 1.', flows: [{ from: 'h', to: 'idx', label: 'have 9f86…?' }, { from: 'h', to: 'st', label: 'PUT 10 chunks' }], badges: [{ node: 'idx', text: 'new, ref=1', tone: 'info' }] },
              { title: 'Ben uploads the same file', text: 'Ben’s client produces exactly the same 10 hashes, because the bytes are identical.', flows: [{ from: 'u2', to: 'h', label: 'cat.mp4' }, { from: 'h', to: 'idx', label: 'have 9f86…?' }], focus: ['u2', 'h', 'idx'] },
              { title: 'Instant upload', text: 'All hashes already exist. Nothing is uploaded: the server just records Ben’s file as the same hash list and bumps refcounts to 2. 40 MB saved, upload took 200 ms.', badges: [{ node: 'idx', text: 'exists, ref=2', tone: 'good' }, { node: 'st', text: '0 bytes sent', tone: 'good' }], focus: ['idx', 'st'] },
              { title: 'Small edits, small uploads', text: 'Ann trims the last second of her video. Only the last chunk changes, so only one new chunk is uploaded. Deleting a file just decrements refcounts; a garbage collector removes chunks at 0.', flows: [{ from: 'h', to: 'st', label: 'PUT 1 chunk' }], badges: [{ node: 'st', text: '+1 chunk', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Tiered storage (hot, warm, cold)** matches cost to how often data is read. **Hot** tiers (SSD, S3 Standard) are fast and pricey; **warm** tiers (S3 Infrequent Access) are cheaper to store but charge per retrieval; **cold / archive** tiers (S3 Glacier, tape) cost almost nothing to store but take minutes to hours to read back. Most data is hot for days and cold forever after, so moving it automatically saves a lot.' },
        {
          type: 'iso',
          scene: {
            title: 'A lifecycle policy moving objects down the tiers',
            nodes: [
              { id: 'app', kind: 'server', x: 0, y: 4, label: 'App', desc: 'Writes new objects and occasionally reads old ones.' },
              { id: 'hot', kind: 'bucket', x: 3, y: 4, label: 'Hot', sub: 'S3 Standard', color: 'red', desc: 'Millisecond reads. ~$23 per TB-month.' },
              { id: 'warm', kind: 'bucket', x: 5.6, y: 4, label: 'Warm', sub: 'Infrequent Access', color: 'orange', desc: 'Same speed, ~half the storage price, but a fee per GB read and a 30-day minimum.' },
              { id: 'cold', kind: 'bucket', x: 8.2, y: 4, label: 'Cold', sub: 'Glacier Deep Archive', color: 'blue', desc: '~$1 per TB-month. Reading requires a restore that takes up to 12 hours.' },
              { id: 'pol', kind: 'doc', x: 5.6, y: 1.2, label: 'Lifecycle rule', sub: '30d → IA, 180d → archive', desc: 'Declarative policy on the bucket. The storage service applies it every day, no code needed.' },
            ],
            edges: [{ from: 'app', to: 'hot' }, { from: 'hot', to: 'warm' }, { from: 'warm', to: 'cold' }, { from: 'pol', to: 'hot', dashed: true }, { from: 'pol', to: 'warm', dashed: true }, { from: 'pol', to: 'cold', dashed: true }],
            steps: [
              { title: 'New data is hot', text: 'Freshly uploaded invoices are viewed often in their first weeks. They land in the hot tier.', flows: [{ from: 'app', to: 'hot', label: 'PUT' }, { from: 'hot', to: 'app', label: 'GET' }], focus: ['app', 'hot'] },
              { title: 'After 30 days → warm', text: 'Reads drop off. The lifecycle rule moves objects to Infrequent Access: ~45% cheaper to store.', flows: [{ from: 'pol', to: 'hot', label: 'transition' }, { from: 'hot', to: 'warm', label: '30 days' }], focus: ['pol', 'hot', 'warm'] },
              { title: 'After 180 days → cold', text: 'Almost never read, but must be kept. Moved to archive at ~5% of the hot price.', flows: [{ from: 'warm', to: 'cold', label: '180 days' }], focus: ['warm', 'cold'], badges: [{ node: 'cold', text: '$1/TB-month', tone: 'good' }] },
              { title: 'Reading cold data', text: 'An auditor asks for a 2-year-old invoice. The app requests a restore and gets the file hours later. Cold is for data you can wait for.', flows: [{ from: 'app', to: 'cold', label: 'restore', color: 'yellow' }], badges: [{ node: 'cold', text: '~12 h restore', tone: 'warn' }] },
              { title: 'Retention and expiry', text: 'After the 7-year legal retention period the rule expires (deletes) objects. Object Lock can stop anyone deleting them earlier.', focus: ['pol', 'cold'], badges: [{ node: 'pol', text: 'expire after 7y', tone: 'info' }] },
            ],
          },
        },
        { type: 'p', text: '**Retention & TTL**: *retention* is the minimum time data must be kept (legal, compliance, backups), often enforced with write-once-read-many locks (S3 Object Lock). *TTL* (time to live) is the maximum: delete temp uploads after 1 day, logs after 30 days, incomplete multipart uploads after 7 days. Without TTLs, storage bills only ever grow.' },
        { type: 'code', lang: 'json', title: 'an S3 lifecycle configuration', code: `
{
  "Rules": [{
    "ID": "invoices",
    "Filter": { "Prefix": "invoices/" },
    "Status": "Enabled",
    "Transitions": [
      { "Days": 30,  "StorageClass": "STANDARD_IA" },
      { "Days": 180, "StorageClass": "DEEP_ARCHIVE" }
    ],
    "Expiration": { "Days": 2555 },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
  }]
}` },
        { type: 'callout', tone: 'tip', text: 'Not sure about access patterns? S3 Intelligent-Tiering moves objects between tiers automatically based on observed access, for a small monitoring fee per object.' },
      ],
    },
    {
      title: 'Media upload pipelines',
      subtopics: ['Photo upload at scale', 'Thumbnails & resizing', 'Async processing of uploads'],
      blocks: [
        { type: 'p', text: '**Photo upload at scale** (Instagram, WhatsApp, any marketplace) follows one shape: the client uploads **directly to object storage** with a pre-signed URL, an event triggers **asynchronous processing**, and finished variants are served from a **CDN**. API servers only handle small JSON requests, so they stay cheap and fast no matter how many gigabytes flow in.' },
        {
          type: 'iso',
          scene: {
            title: 'Upload → event → resize workers → CDN',
            nodes: [
              { id: 'ph', kind: 'phone', x: 0, y: 3.6, label: 'Phone', desc: 'User posts a 12 MB photo.' },
              { id: 'api', kind: 'server', x: 2.8, y: 1.2, label: 'Upload API', desc: 'Handles only small JSON calls: create photo record, sign URL, report status.' },
              { id: 'meta', kind: 'db', x: 5.6, y: 1.6, label: 'Photos DB', sub: 'status per photo', color: 'blue', desc: '`photos(id, user_id, raw_key, status, variants)`: pending → processing → ready / failed.' },
              { id: 'raw', kind: 'bucket', x: 3, y: 6.2, label: 'raw-uploads', sub: 'private', color: 'slate', desc: 'Originals exactly as uploaded. Never served to other users directly.' },
              { id: 'q', kind: 'queue', x: 5.8, y: 6.2, label: 'Upload events', sub: 'SQS / Kafka', desc: 'Bucket notifications (ObjectCreated) land here. Buffers spikes and enables retries.' },
              { id: 'w', kind: 'server', x: 8.6, y: 6.2, label: 'Resize workers', sub: 'auto-scaled', color: 'purple', desc: 'Pull jobs, generate variants, strip EXIF/GPS, run moderation. Scaled on queue depth.' },
              { id: 'th', kind: 'bucket', x: 8.6, y: 3.4, label: 'thumbnails', sub: '150 / 600 / 1080 px', color: 'green', desc: 'Processed variants in efficient formats (WebP/AVIF), safe to cache publicly.' },
              { id: 'cdn', kind: 'cdn', x: 9.4, y: 0.6, label: 'CDN', desc: 'Serves variants from edge locations worldwide.' },
            ],
            edges: [{ from: 'ph', to: 'api' }, { from: 'api', to: 'meta' }, { from: 'ph', to: 'raw' }, { from: 'raw', to: 'q' }, { from: 'q', to: 'w' }, { from: 'w', to: 'th' }, { from: 'w', to: 'meta', dashed: true }, { from: 'th', to: 'cdn' }],
            steps: [
              { title: 'Create + sign', text: 'The phone asks to post a photo. The API inserts `status=pending` and returns a pre-signed PUT URL.', flows: [{ from: 'ph', to: 'api', label: 'POST /photos' }, { from: 'api', to: 'meta', label: 'pending' }], focus: ['ph', 'api', 'meta'] },
              { title: 'Direct upload', text: 'The 12 MB goes straight from the phone to the raw bucket. The API fleet never sees the bytes.', flows: [{ from: 'ph', to: 'raw', label: 'PUT 12 MB' }], focus: ['ph', 'raw'] },
              { title: 'Event, not waiting', text: 'The bucket emits an ObjectCreated event into a queue. The phone already shows “processing…”; nobody waits on a long HTTP request.', flows: [{ from: 'raw', to: 'q', label: 'ObjectCreated' }], focus: ['raw', 'q'] },
              { title: 'Resize in workers', text: 'A worker pulls the job, downloads the original, makes 3 sizes, strips GPS metadata and writes the variants.', flows: [{ from: 'q', to: 'w', label: 'job' }, { from: 'w', to: 'th', label: 'PUT ×3' }], badges: [{ node: 'w', text: 'queue depth → scale', tone: 'info' }] },
              { title: 'Mark ready', text: 'The worker sets `status=ready` with variant keys. The app is notified (push, WebSocket or polling). Failed jobs retry, then go to a dead-letter queue.', flows: [{ from: 'w', to: 'meta', label: 'ready', color: 'green' }], badges: [{ node: 'meta', text: 'ready', tone: 'good' }] },
              { title: 'Serve via CDN', text: 'Followers’ feeds load the 600 px variant from the nearest CDN edge. The original is never shipped to viewers.', flows: [{ from: 'th', to: 'cdn' }, { from: 'cdn', to: 'ph', label: '600px.webp' }], focus: ['th', 'cdn', 'ph'] },
            ],
          },
        },
        { type: 'p', text: '**Thumbnails & resizing**: generate a few fixed sizes (not arbitrary ones, to keep the CDN cache efficient), convert to modern formats (WebP/AVIF), strip EXIF metadata (it can leak GPS location), and fix orientation. Two strategies: **eager** (make all variants right after upload; predictable, wastes work on photos nobody views) or **on-demand** (an image service resizes on the first request and the CDN caches the result; e.g. imgproxy, Cloudinary, Thumbor).' },
        { type: 'p', text: '**Async processing of uploads** makes the system robust: the queue absorbs spikes (New Year’s Eve), workers scale on queue depth, retries handle transient failures, and a dead-letter queue catches poison files. Workers must be **idempotent** (processing the same event twice is harmless; events are delivered at least once), e.g. by writing variants to deterministic keys.' },
        { type: 'code', lang: 'python', title: 'an idempotent resize worker', code: `
from PIL import Image, ImageOps
import io

SIZES = {"s": 150, "m": 600, "l": 1080}

def handle(event):
    key = event["s3"]["object"]["key"]                  # raw/77.jpg
    img = Image.open(io.BytesIO(s3.get_object(Bucket="raw-uploads", Key=key)["Body"].read()))
    img = ImageOps.exif_transpose(img)                  # fix rotation, then drop EXIF
    for name, px in SIZES.items():
        out = io.BytesIO()
        copy = img.copy(); copy.thumbnail((px, px)); copy.save(out, "WEBP", quality=80)
        # deterministic key: re-running the job just overwrites the same file
        s3.put_object(Bucket="thumbnails", Key=f"{photo_id(key)}/{name}.webp", Body=out.getvalue())
    db.execute("UPDATE photos SET status='ready' WHERE raw_key=%s", key)` },
        { type: 'callout', tone: 'sde', text: 'If your API handler reads `request.files` and writes to disk or S3 itself, it will fall over on large uploads and pin your servers. Switch to pre-signed direct uploads + an event-driven worker.' },
      ],
    },
    {
      title: 'Distributed file systems',
      optional: true,
      subtopics: ['HDFS', 'GFS paper', 'Ceph'],
      blocks: [
        { type: 'p', text: 'Before S3 was everywhere, big-data companies built their own distributed file systems to store petabytes on commodity machines. The **GFS paper** (Google File System, 2003) set the template: one **master** keeps all metadata (file names, which 64 MB chunks make up a file, where each chunk lives) in memory, while many **chunkservers** store the chunks, each replicated 3×. Clients ask the master *where*, then talk to chunkservers directly for the data, so the master is never a bandwidth bottleneck. It was designed for huge files, sequential reads and appends, and expected hardware to fail constantly.' },
        { type: 'p', text: '**HDFS** (Hadoop Distributed File System) is the open-source version of GFS: a **NameNode** (metadata) and many **DataNodes** (128 MB blocks, replicated 3×, rack-aware placement). It powered Hadoop MapReduce, Hive and early Spark, where computation is moved to the nodes holding the data. Its weak spots are the NameNode (memory limit on file count, needs HA standby) and millions of small files.' },
        {
          type: 'iso',
          scene: {
            title: 'HDFS / GFS: ask the master, stream from data nodes',
            nodes: [
              { id: 'cl', kind: 'server', x: 0, y: 3.6, label: 'Client', sub: 'Spark job', desc: 'Writes and reads very large files.' },
              { id: 'nn', kind: 'box', x: 3.2, y: 1, label: 'NameNode', sub: 'metadata only', color: 'indigo', desc: 'Keeps the namespace and block → DataNode map in memory. Never handles file data.' },
              { id: 'dn1', kind: 'server', x: 6.4, y: 1.2, label: 'DataNode 1', sub: 'rack A', desc: 'Stores 128 MB blocks on local disks and heartbeats to the NameNode.' },
              { id: 'dn2', kind: 'server', x: 6.4, y: 3.8, label: 'DataNode 2', sub: 'rack B', desc: 'Stores blocks; on a different rack for fault tolerance.' },
              { id: 'dn3', kind: 'server', x: 6.4, y: 6.4, label: 'DataNode 3', sub: 'rack B', desc: 'Stores blocks.' },
            ],
            edges: [{ from: 'cl', to: 'nn' }, { from: 'cl', to: 'dn1' }, { from: 'dn1', to: 'dn2' }, { from: 'dn2', to: 'dn3' }, { from: 'nn', to: 'dn1', dashed: true }, { from: 'nn', to: 'dn2', dashed: true }, { from: 'nn', to: 'dn3', dashed: true }],
            steps: [
              { title: 'Where should block 1 go?', text: 'The client asks the NameNode to add a block to `/logs/day.log`. The NameNode picks three DataNodes on two racks.', flows: [{ from: 'cl', to: 'nn', label: 'addBlock' }, { from: 'nn', to: 'cl', label: 'DN1, DN2, DN3' }], focus: ['cl', 'nn'] },
              { title: 'Pipeline write', text: 'The client streams data to DN1, which forwards to DN2, which forwards to DN3. Acks travel back up the chain.', flows: [{ from: 'cl', to: 'dn1', label: '128 MB' }, { from: 'dn1', to: 'dn2' }, { from: 'dn2', to: 'dn3' }], focus: ['cl', 'dn1', 'dn2', 'dn3'] },
              { title: 'Read from the nearest', text: 'A reader asks the NameNode for block locations and reads from the closest replica (same node or rack if possible).', flows: [{ from: 'cl', to: 'nn', label: 'locations?' }, { from: 'dn1', to: 'cl', label: 'block' }], focus: ['cl', 'nn', 'dn1'] },
              { title: 'A DataNode dies', text: 'DN3 stops heartbeating. After a timeout the NameNode marks its blocks under-replicated and schedules new copies from the survivors.', down: ['dn3'], flows: [{ from: 'dn2', to: 'dn1', label: 're-replicate', color: 'green' }], badges: [{ node: 'nn', text: 'replicas 2/3 → fix', tone: 'warn' }] },
            ],
          },
        },
        { type: 'p', text: '**Ceph** removes the central metadata server for data placement. It stores everything as objects in **RADOS** and computes each object’s location with the **CRUSH** algorithm, a deterministic hash over the cluster map, so any client can work out where data lives without asking anyone. On top of RADOS, Ceph offers all three storage types: block (RBD, used by OpenStack and Kubernetes volumes), file (CephFS) and an S3-compatible object gateway (RGW).' },
        { type: 'callout', tone: 'tip', text: 'Today most new big-data platforms store data on S3 / GCS / ADLS instead of HDFS (“separate storage from compute”), but the GFS ideas of chunking, metadata/data separation and replication are exactly what those object stores do inside.' },
      ],
    },
    {
      title: 'Data lakes',
      optional: true,
      subtopics: ['Lakehouse (Delta, Iceberg)', 'Parquet / columnar formats'],
      blocks: [
        { type: 'p', text: 'A **data lake** is cheap object storage holding raw and processed data files (events, logs, database exports) that many engines (Spark, Trino, Athena, DuckDB) can query. It is cheap and flexible, but plain files have no transactions: two jobs writing at once, or a job failing halfway, leave readers seeing half-written data, and there is no easy way to update or delete rows.' },
        { type: 'p', text: '**Parquet / columnar formats** make lakes fast. Parquet stores each column separately, compressed, with min/max statistics per block. A query for `SUM(amount) WHERE country = \'NL\'` reads only two columns and skips blocks whose min/max rule them out, often reading 1–5% of the file. ORC is a similar format; Avro is row-based and better for streaming records.' },
        { type: 'p', text: 'A **lakehouse** adds a table format on top of Parquet files: **Delta Lake**, **Apache Iceberg** or **Apache Hudi**. A transaction log / metadata tree records exactly which files make up each version of the table. That gives ACID commits (readers see all of a write or none), `UPDATE`/`DELETE`/`MERGE`, schema evolution, and **time travel** (query the table as of yesterday). Warehouses and lakes converge: one copy of data in open formats, queried by many engines.' },
        {
          type: 'table',
          head: ['', 'Raw data lake', 'Lakehouse (Iceberg / Delta)', 'Warehouse (Snowflake, BigQuery)'],
          rows: [
            ['Storage', 'Files on S3', 'Parquet files on S3 + table metadata', 'Proprietary, managed'],
            ['Transactions', 'No', 'Yes (snapshot isolation)', 'Yes'],
            ['Updates / deletes', 'Rewrite files by hand', '`MERGE`, `DELETE` (GDPR)', 'Yes'],
            ['Engines', 'Any', 'Spark, Trino, Flink, Snowflake, DuckDB…', 'Mostly its own'],
            ['Cost', 'Lowest', 'Low', 'Higher, but simplest'],
          ],
        },
        { type: 'code', lang: 'sql', title: 'Iceberg: transactions and time travel on S3 files', code: `
-- Spark SQL with an Iceberg catalog
CREATE TABLE lake.orders (id BIGINT, country STRING, amount DECIMAL(10,2), ts TIMESTAMP)
USING iceberg PARTITIONED BY (days(ts));

DELETE FROM lake.orders WHERE id = 981;            -- row-level delete on a data lake

SELECT SUM(amount) FROM lake.orders
FOR TIMESTAMP AS OF '2026-05-01 00:00:00'          -- time travel
WHERE country = 'NL';                               -- reads only 2 Parquet columns` },
      ],
    },
  ],
  sde: [
    'Never stream large uploads through your API: issue pre-signed PUT URLs (multipart for big files), and store only metadata and the object key in your database.',
    'Keep buckets private by default; hand out short-lived pre-signed GETs after a permission check, and put a CDN in front of anything public.',
    'Make upload processing async and idempotent: bucket event → queue → workers with retries, a dead-letter queue, and deterministic output keys.',
    'Add lifecycle rules on day one: TTL for temp files and incomplete multipart uploads, tier transitions for old data, retention for anything legal. Check the storage bill per prefix.',
    'Choose the storage type in design reviews explicitly: block for databases, shared file only for legacy POSIX needs, object for everything big or user-generated.',
    'Send checksums with uploads and verify downloads for anything important (backups, ML datasets); corruption between hops is rare but real at scale.',
    'For analytics exports, write Parquet (partitioned by date) instead of CSV/JSON; queries in Athena / Spark / DuckDB get 10–100× cheaper.',
  ],
  project: 'Design a Dropbox-like file sync: chunking, dedup, metadata DB, conflict handling.',
  tools: 'S3, MinIO',
};

export default chapter;
