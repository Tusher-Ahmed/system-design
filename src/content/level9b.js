export default {
  num: 9,
  title: 'ইন্টারভিউ ও প্র্যাকটিস',
  lessons: [
    {
      id: 'practice-problems-4',
      after: 'practice-problems-3',
      title: 'প্র্যাকটিস সেট ৪: Key-Value Store, Message Queue, Distributed Cache, ID Generator',
      summary: 'Infrastructure ধরনের চারটি সমস্যা — যেগুলো অন্য সব সিস্টেমের ভিত্তি; partitioning, replication, quorum আর clock নিয়ে গভীর অনুশীলন',
      minutes: 55,
      tags: ['practice', 'interview', 'infrastructure', 'distributed-systems'],
      stage: 'advanced',
      blocks: [
        { t: 'h', text: 'এই সেটে কী অনুশীলন হবে' },
        {
          t: 'p',
          text: 'আগের তিনটা সেটের সমস্যাগুলো ছিল **product** — ইউজার সরাসরি যা দেখে। এই সেটের চারটি সমস্যা **infrastructure** — যেগুলো আপনি এতদিন “Redis নেব”, “Kafka নেব” বলে ব্যবহার করেছেন, এবার সেগুলো নিজেই বানাতে হবে। Senior ও staff লেভেলের ইন্টারভিউতে এগুলো খুব আসে, কারণ এখানে লুকানোর জায়গা নেই: partitioning, replication, consistency, failure detection — সব নিজের মুখে ব্যাখ্যা করতে হয়।\n\nপ্রতিটি সমস্যায় ৪০–৪৫ মিনিট টাইমার দিন। আগে নিজে চেষ্টা করুন, তারপর **হিন্ট ১**, **হিন্ট ২**, শেষে **সমাধানের রূপরেখা**। রূপরেখায় প্রতিবার একই কাঠামো: requirements → estimation → API → data model → architecture → deep dive → trade-off → failure handling।',
        },
        {
          t: 'note',
          kind: 'tip',
          title: 'Infrastructure সমস্যায় ইন্টারভিউয়ার কী খোঁজেন',
          text: 'Product সমস্যায় “Cassandra ব্যবহার করব” বললেই অনেক সময় চলে। এখানে সেটা চলবে না — ইন্টারভিউয়ার জানতে চাইবেন Cassandra **ভেতরে** কী করে। তাই প্রতিটি উপাদানের জন্য তিনটা প্রশ্নের উত্তর প্রস্তুত রাখুন: ডেটা কোথায় যায় (partitioning), কয়টা কপি থাকে (replication), আর কপিগুলো অমিল হলে কী হয় (consistency ও conflict resolution)।',
        },

        { t: 'h', text: 'সমস্যা ১: Distributed Key-Value Store' },
        {
          t: 'p',
          text: 'Amazon DynamoDB বা Cassandra-র মতো একটা distributed key-value store ডিজাইন করুন। অপারেশন মাত্র তিনটা: `put(key, value)`, `get(key)`, `delete(key)`। কিন্তু ডেটা কয়েকশো TB, সার্ভার শতাধিক, আর কোনো একটা সার্ভার বা পুরো একটা data center (AZ) বন্ধ হলেও লেখা-পড়া চালু থাকতে হবে।',
        },
        {
          t: 'list',
          items: [
            'Value-র আকার কত বড় হতে পারে? মোট ডেটা কত?',
            'Read আর write-এর অনুপাত কত? Latency লক্ষ্য কত (p99)?',
            'Consistency কতটা দরকার — সদ্য লেখা মান সাথে সাথে পড়তে হবে, নাকি কয়েকশো ms পরে হলেও চলে?',
            'দুটো ক্লায়েন্ট একই key একসাথে লিখলে কোনটা টিকবে?',
            'নোড যোগ বা বাদ দিলে কতটা ডেটা সরবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'তিনটা আলাদা প্রশ্ন আলাদাভাবে সমাধান করুন: (১) কোন key কোন নোডে — **consistent hashing** (virtual node সহ), যাতে নোড যোগ হলে মাত্র ~1/N ডেটা সরে। (২) কয়টা কপি — ring-এ পরের N টা আলাদা নোডে। (৩) কপি অমিল হলে — **quorum** (R + W > N) আর একটা version নিয়ম।' },
            { q: 'হিন্ট ২', a: 'প্রতিটি নোডের ভেতরে write-heavy কাজের জন্য **LSM tree** ভাবুন: commit log (টেকসই), memtable (মেমরিতে), পরে SSTable ফাইলে flush, পেছনে compaction। নোড সাময়িক বন্ধ হলে অন্য নোড তার লেখা ধরে রাখবে (**hinted handoff**), আর পেছনে **Merkle tree** দিয়ে কপিগুলো মিলিয়ে নেবে (anti-entropy)।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** put/get/delete; value ≤ ১ MB (গড় ~১ KB); p99 read < ১০ ms; ৯৯.৯৯% availability; tunable consistency (প্রতি রিকোয়েস্টে ONE / QUORUM / ALL); নোড যোগ-বাদ চালু অবস্থায়। বাইরে: range query, transaction, secondary index।\n\n**Estimation (ধরা যাক):** মোট ডেটা ১০০ TB, replication factor ৩ → ৩০০ TB raw। প্রতি নোডে ৪ TB SSD, ৭০% পর্যন্ত ভরাট (compaction-এর জায়গা লাগে) → ~২.৮ TB কাজে লাগে → **~১১০টা নোড**। ট্রাফিক: ১০ লাখ read/s + ২ লাখ write/s। Quorum-এ প্রতি read ২ নোডে, প্রতি write ৩ নোডে যায় → নোড-স্তরে ~২০ লাখ + ৬ লাখ = ২৬ লাখ ops/s ÷ ১১০ ≈ **~২৪ হাজার ops/s প্রতি নোড** — SSD-তে সম্ভব।\n\n**API:** `PUT /kv/{key}` (body = value, header `consistency=QUORUM`, ঐচ্ছিক `context` = আগের version) → `200 {version}` · `GET /kv/{key}?consistency=ONE` → `{value, version}` (conflict থাকলে একাধিক sibling) · `DELETE /kv/{key}` → tombstone লেখে। বাস্তবে HTTP-র বদলে binary protocol / gRPC আর smart client library।\n\n**Data model:** প্রতিটি record = `key → {value, version (vector clock বা hybrid timestamp), tombstone flag, ttl}`। নোডের ভেতরে LSM: commit log → memtable → SSTable (sorted, immutable) + প্রতিটি SSTable-এ Bloom filter ও sparse index।\n\n**Architecture:** কোনো master নেই — সব নোড সমান। ক্লায়েন্ট যেকোনো নোডে (বা token-aware client সরাসরি owner-এ) রিকোয়েস্ট পাঠায়; সেই নোড **coordinator** হয়ে preference list-এর N টা replica-তে পাঠায়। Membership ও কে বেঁচে আছে তা **gossip** দিয়ে ছড়ায়।\n\n**Deep dive:** (১) **Partitioning:** ring-এ প্রতি physical নোডের ~২৫৬টা virtual node — লোড সমান হয়, নতুন নোড অনেক নোড থেকে অল্প অল্প ডেটা নেয়। (২) **Replication:** key-র পরের তিনটা **আলাদা physical নোড**, আর ভিন্ন AZ-তে (rack-aware placement)। (৩) **Quorum:** N=3, W=2, R=2 → R+W>N, তাই read-এ অন্তত একটা নোড সর্বশেষ লেখা দেখবে। Latency বেশি জরুরি হলে R=1 (eventual)। (৪) **Conflict:** সহজ পথ LWW (last-write-wins, timestamp দিয়ে) — কিন্তু clock skew-এ লেখা হারায়; নিরাপদ পথ vector clock — অমিল হলে দুটো sibling ক্লায়েন্টকে ফেরত, অ্যাপ merge করে (Dynamo-র shopping cart)। (৫) **Read repair:** read-এ পুরনো কপি দেখলে coordinator সাথে সাথে ঠিক করে দেয়। (৬) **Anti-entropy:** প্রতিটি key range-এর Merkle tree মিলিয়ে শুধু অমিল অংশ পাঠানো। (৭) **Failure detection:** gossip heartbeat + phi accrual detector — “নিশ্চিত মৃত” না বলে সন্দেহের মাত্রা দেয়।\n\n**Trade-off:** এই ডিজাইন **AP** (CAP অনুযায়ী) — partition-এ লেখা নেয়, পরে মেলায়। Strong consistency লাগলে (যেমন lock, config) Raft-ভিত্তিক CP store (etcd-এর মতো) ভালো, কিন্তু leader-এর উপর write সীমিত আর partition-এ minority অংশ লিখতে পারে না। LWW সহজ কিন্তু লেখা হারায়; vector clock নির্ভুল কিন্তু ক্লায়েন্টকে merge করতে হয়।\n\n**Failure handling:** (১) নোড কয়েক মিনিট বন্ধ → **sloppy quorum + hinted handoff**: অন্য নোড লেখা ধরে রাখে, ফিরলে ফেরত দেয়। (২) নোড স্থায়ীভাবে মৃত → নতুন নোড যোগ, বাকি replica থেকে stream করে ডেটা পায়। (৩) পুরো AZ বন্ধ → তিন AZ-তে তিন কপি, তাই W=2/R=2 তখনও সম্ভব। (৪) Delete-এর পর পুরনো কপি “ফিরে আসা” → tombstone কিছুদিন (gc grace, যেমন ১০ দিন) রাখা, তার আগেই repair চালানো। (৫) Disk-এ নীরব নষ্ট ডেটা → প্রতিটি block-এ checksum।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Client app', sub: 'token-aware library', kind: 'client' }],
            [{ label: 'Coordinator নোড', sub: 'যেকোনো নোড হতে পারে', kind: 'service' }],
            {
              label: 'Consistent hash ring (N=3, AZ-aware)',
              nodes: [
                { label: 'নোড A', sub: 'AZ-1', kind: 'db' },
                { label: 'নোড B', sub: 'AZ-2', kind: 'db' },
                { label: 'নোড C', sub: 'AZ-3', kind: 'db' },
              ],
            },
            [
              { label: 'Commit log + Memtable', sub: 'প্রতি নোডে', kind: 'cache' },
              { label: 'SSTable + Bloom filter', sub: 'compaction', kind: 'storage' },
            ],
            [{ label: 'Gossip + Merkle anti-entropy', sub: 'পেছনের কাজ', kind: 'worker' }],
          ],
          caption: 'আমাদের ডিজাইন — masterless ring; coordinator W=2 ack পেলেই ক্লায়েন্টকে সফল জানায়',
        },

        { t: 'h', text: 'সমস্যা ২: Distributed Message Queue' },
        {
          t: 'p',
          text: 'Kafka-র মতো একটা distributed message queue ডিজাইন করুন। Producer মেসেজ পাঠাবে একটা topic-এ, আর একাধিক consumer group নিজের গতিতে পড়বে। কোনো মেসেজ একবার “গৃহীত” বলার পর হারানো যাবে না, একই key-র মেসেজগুলো ক্রম অনুযায়ী পৌঁছাতে হবে, আর মেসেজ ৭ দিন রাখতে হবে যাতে নতুন consumer চাইলে পেছন থেকে পড়তে পারে।',
        },
        {
          t: 'list',
          items: [
            'সেকেন্ডে কত মেসেজ, গড় আকার কত?',
            'Ordering কতটুকু লাগবে — পুরো topic-এ, নাকি প্রতি key-তে?',
            'Delivery guarantee: at-most-once, at-least-once, নাকি exactly-once?',
            'Consumer মেসেজ পড়ার পর কি সেটা মুছে যাবে (queue), নাকি থেকে যাবে (log)?',
            'একটা মেসেজ বারবার প্রসেস ব্যর্থ হলে কী হবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'মূল ধারণা: topic-কে কয়েকটা **partition**-এ ভাগ করুন, আর প্রতিটি partition একটা **append-only log** — শুধু শেষে লেখা হয়, প্রতিটি মেসেজের একটা offset। Consumer নিজের offset মনে রাখে; broker-কে প্রতিটি মেসেজের অবস্থা মনে রাখতে হয় না। এতে sequential disk I/O হয়, যা random I/O-র চেয়ে বহুগুণ দ্রুত।' },
            { q: 'হিন্ট ২', a: 'টেকসই করতে প্রতিটি partition-এর একটা leader ও কয়েকটা follower। Producer `acks=all` দিলে leader তখনই ack দেবে যখন **in-sync replica (ISR)**-রা লিখে ফেলেছে। Consumer-রা যতটুকু পড়তে পারবে সেটা **high watermark** — সব ISR-এ যা আছে শুধু সেটুকু।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** produce/consume; প্রতি partition-এ ordering; ack-করা মেসেজ হারাবে না; ৭ দিন retention; consumer group (একটা group-এর মধ্যে প্রতিটি partition একজন consumer পায়); at-least-once ডিফল্ট, ঐচ্ছিক exactly-once। p99 produce latency < ৫০ ms।\n\n**Estimation (ধরা যাক):** ১০ লাখ msg/s × ১ KB = **১ GB/s ingress**। RF=৩ → ডিস্কে ৩ GB/s লেখা। ৭ দিন: ১ GB/s × ৮৬,৪০০ × ৭ ≈ **৬০৫ TB**, ×৩ ≈ **~১.৮ PB**। প্রতি broker ~১০০ MB/s টেকসই লেখা ধরলে ৩০টা broker যথেষ্ট throughput-এ, কিন্তু storage-এ প্রতি broker ৬০ TB — অনেক বেশি। তাই হয় ~১০০টা broker × ~১৮ TB, অথবা **tiered storage** (পুরনো segment S3-এ, broker-এ শুধু শেষ ১ দিন)। Consumer egress: ৩টা group পড়লে ৩ GB/s।\n\n**API:** `produce(topic, key, value, acks)` → `{partition, offset}` · `fetch(topic, partition, offset, max_bytes)` → মেসেজের batch · `commit(group, topic, partition, offset)` · `createTopic(name, partitions, rf)`।\n\n**Data model:** partition = ফোল্ডার; ভেতরে ১ GB-র **segment** ফাইল (`00000000000012345678.log`), প্রতিটির সাথে sparse **offset index** (offset → ফাইলের byte position) আর time index। Consumer offset একটা internal compacted topic-এ (`__consumer_offsets`)। Cluster metadata (কোন partition-এর leader কে) একটা Raft-ভিত্তিক controller quorum-এ।\n\n**Architecture:** Producer → partition leader broker → follower-রা leader থেকে pull করে replicate। Controller নোড (Raft) broker-দের স্বাস্থ্য দেখে, leader বদলায়। Consumer group coordinator কোন consumer কোন partition পাবে তা ঠিক করে।\n\n**Deep dive:** (১) **কেন দ্রুত:** sequential append, OS page cache, `sendfile` দিয়ে zero-copy (ডিস্ক থেকে সরাসরি socket), producer-এ batching ও compression (lz4/zstd)। (২) **Partition key:** `hash(key) % partitions` — একই order_id-র সব ইভেন্ট একই partition-এ, তাই ক্রম ঠিক থাকে। (৩) **Durability:** `acks=all` + `min.insync.replicas=2` → অন্তত দুটো কপি ছাড়া write গৃহীত হয় না। (৪) **Exactly-once:** idempotent producer (producer id + sequence number, broker duplicate ফেলে দেয়) আর transaction (read-process-write এক atomic ধাপে)। (৫) **Retention:** সময়/আকারে পুরনো segment মুছে ফেলা; অথবা **log compaction** — প্রতি key-র শুধু শেষ মান রাখা। (৬) **Queue semantics:** কাজের queue হিসেবে চাইলে retry topic ও **dead letter queue (DLQ)**।\n\n**Trade-off:** বেশি partition = বেশি parallelism, কিন্তু বেশি file handle, ধীর leader election, আর group-এর মধ্যে consumer সংখ্যা ≤ partition সংখ্যা। `acks=1` দ্রুত কিন্তু leader মারা গেলে শেষ কয়েকটা মেসেজ হারাতে পারে। Pull মডেল consumer-কে নিজের গতি ঠিক করতে দেয় (backpressure স্বাভাবিক), কিন্তু খালি থাকলে long-poll লাগে।\n\n**Failure handling:** (১) Leader broker মারা গেলে controller ISR থেকে নতুন leader বানায় — ISR-এর বাইরের পিছিয়ে থাকা replica-কে leader বানানো (unclean election) বন্ধ, কারণ তাতে ডেটা হারায়। (২) Consumer crash → rebalance, অন্য consumer শেষ committed offset থেকে পড়ে → কিছু মেসেজ আবার আসবে, তাই consumer-কে idempotent হতে হবে। (৩) Poison message → নির্দিষ্ট সংখ্যক retry-র পর DLQ, যাতে পুরো partition আটকে না থাকে। (৪) Disk ভরে যাওয়া → retention alert, tiered storage। (৫) Consumer lag বাড়তে থাকা → lag monitor, consumer বাড়ানো (partition সংখ্যা পর্যন্ত)।',
            },
          ],
        },
        {
          t: 'calc',
          title: 'Message queue-এর আকার (আমাদের ধরে নেওয়া সংখ্যায়)',
          rows: [
            { label: 'Ingress', expr: '১০ লাখ msg/s × ১ KB', value: '~১ GB/s' },
            { label: 'Replication সহ ডিস্কে লেখা', expr: '১ GB/s × ৩', value: '~৩ GB/s' },
            { label: '৭ দিনের ডেটা (এক কপি)', expr: '১ GB/s × ৬,০৪,৮০০ s', value: '~৬০৫ TB' },
            { label: 'RF=৩ সহ মোট storage', expr: '৬০৫ TB × ৩', value: '~১.৮ PB' },
            { label: 'Throughput-এর জন্য broker', expr: '৩ GB/s ÷ ১০০ MB/s', value: '~৩০টা' },
            { label: 'Storage-এর জন্য broker (১৮ TB করে)', expr: '১.৮ PB ÷ ১৮ TB', value: '~১০০টা' },
          ],
          note: 'Storage-ই আসল চালক — তাই tiered storage (পুরনো segment object storage-এ) খরচ অনেক কমায়।',
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Producers', sub: 'order, payment, click', kind: 'client' }],
            {
              label: 'Broker cluster',
              nodes: [
                { label: 'Broker 1', sub: 'P0 leader, P1 follower', kind: 'queue' },
                { label: 'Broker 2', sub: 'P1 leader, P2 follower', kind: 'queue' },
                { label: 'Broker 3', sub: 'P2 leader, P0 follower', kind: 'queue' },
              ],
            },
            [{ label: 'Controller quorum', sub: 'Raft metadata', kind: 'service' }, { label: 'Tiered storage', sub: 'পুরনো segment', kind: 'storage' }],
            [{ label: 'Consumer group A', sub: 'analytics', kind: 'worker' }, { label: 'Consumer group B', sub: 'notification', kind: 'worker' }],
          ],
          caption: 'প্রতিটি partition-এর leader আলাদা broker-এ — লোড ছড়িয়ে যায়, একটা broker মারা গেলে শুধু তার leader partition-গুলোর election হয়',
        },

        { t: 'h', text: 'সমস্যা ৩: Distributed Cache' },
        {
          t: 'p',
          text: 'Memcached বা Redis Cluster-এর মতো একটা distributed cache ডিজাইন করুন, যেটা একটা বড় ই-কমার্স সাইটের (ধরা যাক Daraz-এর মতো) প্রোডাক্ট, সেশন ও প্রাইসিং ডেটা মেমরিতে রাখবে। Data center-এর ভেতরে p99 latency ১ ms-এর নিচে, সেকেন্ডে কয়েক মিলিয়ন অপারেশন, আর কয়েকটা cache নোড পড়ে গেলেও ডাটাবেস যেন ভেঙে না পড়ে।',
        },
        {
          t: 'list',
          items: [
            'মোট hot ডেটা কত? গড় value-র আকার?',
            'Cache-এ পুরনো (stale) ডেটা কতক্ষণ সহ্য করা যায়?',
            'মেমরি ভরে গেলে কোন key বাদ যাবে?',
            'একটা key-তে (যেমন ঈদ সেলের হোমপেজ ব্যানার) সেকেন্ডে লাখো read এলে?',
            'Cache নোড মারা গেলে কি ডেটা হারানো চলবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'প্রতিটি নোডের ভেতরটা সহজ: একটা **hash table** + eviction-এর জন্য **LRU list** (বা approximated LRU)। কঠিন অংশ নোডের বাইরে — key কোন নোডে যাবে (consistent hashing বা fixed hash slot), আর নোড পড়লে হঠাৎ miss-এর বন্যা থেকে DB-কে কীভাবে বাঁচাবেন।' },
            { q: 'হিন্ট ২', a: 'দুটো বিপদ আলাদা করে ভাবুন: **cache stampede** (জনপ্রিয় key expire হলে হাজার রিকোয়েস্ট একসাথে DB-তে) আর **hot key** (একটা key-র চাপ একটা নোডের সীমা ছাড়ায়)। প্রথমটার জন্য lease / request coalescing, দ্বিতীয়টার জন্য app সার্ভারে ছোট local cache বা key-কে কয়েকটা কপিতে ভাগ করা।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** `get/set/delete` TTL সহ, `mget`; p99 < ১ ms (একই DC); eviction; নোড যোগ-বাদে ন্যূনতম miss; cache **source of truth নয়** — ডেটা হারালে DB থেকে আবার আনা যায়।\n\n**Estimation (ধরা যাক):** hot ডেটা ১০ TB, প্রতি নোডে ৬৪ GB RAM-এর ~৫০ GB ব্যবহারযোগ্য → **~২০০টা নোড** (replica ধরলে ৪০০)। ট্রাফিক ৫০ লাখ ops/s ÷ ২০০ = **২৫ হাজার ops/s প্রতি নোড** — একটা Redis/Memcached নোড স্বচ্ছন্দে ১ লাখ+ পারে। Network: গড় ১ KB × ৫০ লাখ = ৫ GB/s মোট, প্রতি নোডে ২৫ MB/s। কিন্তু একটা hot key-তে ২ লাখ read/s × ১০ KB = ২ GB/s — এক নোডের NIC-ই সামলাতে পারবে না।\n\n**API:** `GET key` · `SET key value ttl` · `DEL key` · `MGET k1 k2 ...` · `CAS key value version` (compare-and-set, race এড়াতে) · `LEASE_GET key` (stampede ঠেকাতে)।\n\n**Data model:** নোডের ভেতরে hash table (key → item pointer), item = `{key, value, ttl, cas_version, lru_prev, lru_next}`; মেমরি fragmentation কমাতে slab allocator (Memcached) বা jemalloc (Redis)। Eviction: LRU, বা ঘন ঘন ব্যবহার বিবেচনায় LFU। TTL lazy (পড়ার সময় চেক) + পেছনে নমুনা নিয়ে মুছা।\n\n**Architecture:** App সার্ভারে client library (বা পাশে একটা proxy, যেমন mcrouter/twemproxy) key hash করে নোড বের করে। Cluster map একটা config service-এ (etcd/ZooKeeper)। প্রতিটি shard-এ primary + replica (অন্য AZ-এ)।\n\n**Deep dive:** (১) **Sharding:** consistent hashing (নোড যোগে ~1/N key সরে) বা Redis Cluster-এর মতো ১৬,৩৮৪টা fixed hash slot — slot সরানো সহজ ও নির্ধারিত। (২) **Cache-aside pattern:** read miss → DB → cache-এ set; write → DB আপডেট → cache **delete** (set নয় — দুটো concurrent write উল্টো ক্রমে set করলে পুরনো মান থেকে যায়)। (৩) **Stampede:** lease — miss-এ প্রথম জন একটা lease token পায়, বাকিরা কয়েক ms অপেক্ষা করে আবার পড়ে; অথবা TTL শেষ হওয়ার আগে সম্ভাবনাভিত্তিক early refresh। (৪) **Hot key:** app সার্ভারে ১–৫ সেকেন্ডের in-process L1 cache; বা `banner#1..banner#8` নামে ৮টা কপি, read-এ র‍্যান্ডম একটা। (৫) **Warm-up:** নতুন নোড বা নতুন region চালুর আগে জনপ্রিয় key আগে ভরে নেওয়া।\n\n**Trade-off:** Replica রাখলে মেমরি খরচ দ্বিগুণ, কিন্তু নোড পড়লে DB-তে miss-এর ঝড় কম। দীর্ঘ TTL = বেশি hit rate কিন্তু বেশি stale; ছোট TTL = তাজা কিন্তু DB-তে বেশি চাপ। Client-side hashing দ্রুত (এক hop কম) কিন্তু প্রতিটি অ্যাপে library আপডেট লাগে; proxy সহজ কিন্তু এক hop বেশি।\n\n**Failure handling:** (১) নোড মারা গেলে replica promote; replica না থাকলে তার key-গুলো অন্য নোডে চলে যায় এবং কিছুক্ষণ miss। (২) Miss-এর ঝড় থেকে DB বাঁচাতে DB-র সামনে concurrency limit / circuit breaker, আর একটা ছোট **gutter pool** (মৃত নোডের রিকোয়েস্ট অল্প সময়ের TTL সহ সেখানে)। (৩) Network partition-এ stale read হতে পারে — তাই টাকা বা স্টকের মতো জিনিসে cache-এর মান দিয়ে চূড়ান্ত সিদ্ধান্ত নয়। (৪) Cache পুরো বন্ধ হলে graceful degradation — কম জরুরি ফিচার (recommendation) বন্ধ, মূল পথ চালু।',
            },
          ],
        },
        {
          t: 'flow',
          steps: [
            { label: 'App সার্ভার', sub: 'L1 local cache (২ s)', kind: 'service' },
            { label: 'Client library', sub: 'hash → slot → নোড', kind: 'other' },
            { label: 'Cache নোড', sub: 'hit হলে ফেরত', kind: 'cache' },
            { label: 'Miss → lease', sub: 'শুধু একজন DB-তে যায়', kind: 'worker' },
            { label: 'Database', sub: 'source of truth', kind: 'db' },
          ],
          caption: 'Read path — প্রতিটি স্তর DB-কে আড়াল করে; lease নিশ্চিত করে একটা key-র জন্য একবারই DB query',
        },

        { t: 'h', text: 'সমস্যা ৪: Unique ID Generator Service' },
        {
          t: 'p',
          text: 'একটা কোম্পানির শতাধিক microservice-এর জন্য unique ID দেওয়ার সার্ভিস ডিজাইন করুন — order id, payment id, message id ইত্যাদি। ID হবে 64-bit সংখ্যা, মোটামুটি সময় অনুযায়ী সাজানো যাবে, একাধিক data center-এ একসাথে তৈরি হবে কিন্তু কখনো duplicate হবে না, আর peak-এ সেকেন্ডে ১০ লাখ ID লাগতে পারে।',
        },
        {
          t: 'list',
          items: [
            'ID কি কঠোরভাবে ক্রমিক (১, ২, ৩...) হতে হবে, নাকি শুধু মোটামুটি সময়ক্রমে?',
            '64-bit কেন? UUID (128-bit) হলে কী সমস্যা?',
            'প্রতিটি ID-র জন্য network call গ্রহণযোগ্য, নাকি library হিসেবে লাগবে?',
            'সার্ভারের ঘড়ি পিছিয়ে গেলে কী হবে?',
            'ID দেখে বাইরের কেউ ব্যবসার আকার (দিনে কত অর্ডার) আন্দাজ করতে পারলে কি সমস্যা?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'একটা কেন্দ্রীয় DB-র auto-increment সহজ, কিন্তু SPOF আর প্রতিটি ID-তে একটা write। পরিবর্তে 64-bit-কে ভাগ করুন: সামনে **timestamp** (সাজানোর জন্য), মাঝে **worker id** (কে বানাল), শেষে **sequence** (একই ms-এ কততম) — Twitter-এর Snowflake ধারণা।' },
            { q: 'হিন্ট ২', a: 'দুটো সূক্ষ্ম সমস্যা: (১) দুটো নোড যেন কখনো একই worker id না পায় — etcd/ZooKeeper-এ lease দিয়ে নিন। (২) NTP ঘড়ি পিছিয়ে দিলে একই timestamp আবার আসবে — শেষ ব্যবহৃত timestamp মনে রেখে ঘড়ি পিছালে অপেক্ষা করুন বা error দিন।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** 64-bit সংখ্যা; globally unique; মোটামুটি সময়ক্রমে সাজানো (k-sorted); peak ১০ লাখ ID/s; p99 < ১ ms; প্রতি ID-তে কোনো কেন্দ্রীয় coordination নয়; ৯৯.৯৯% availability। কঠোর ক্রমিক (gap ছাড়া) **নয়**।\n\n**Estimation:** Layout: ১ bit sign + **৪১ bit ms timestamp** (২^৪১ ms ≈ **~৬৯ বছর**, custom epoch থেকে) + **১০ bit worker** (১,০২৪টা worker) + **১২ bit sequence** (প্রতি ms-এ ৪,০৯৬টা)। এক worker = ৪,০৯৬ × ১,০০০ ≈ **৪০ লাখ ID/s** তাত্ত্বিক সীমা — ১০ লাখ peak-এর জন্য একটা worker-ই যথেষ্ট, availability-র জন্য প্রতি DC-তে কয়েকটা। Storage: 8 byte বনাম UUID-এর 16 byte — ১০০ কোটি row-এ primary key ও প্রতিটি index-এ ~৮ GB করে সাশ্রয়।\n\n**API:** `GET /ids?count=100` → `[id1, ..., id100]` (batch-এ network খরচ ভাগ হয়) · `GET /ids/{id}/decode` → `{timestamp, worker, sequence}` (debugging)। সবচেয়ে ভালো: একটা **embedded library**, যাতে network hop-ই না লাগে — সার্ভিসটা শুধু worker id বিলি করে।\n\n**Data model:** etcd-এ `/idgen/workers/{worker_id}` → `{host, lease_id}` TTL ৩০ s সহ। প্রতিটি generator-এর মেমরিতে `last_ts` ও `sequence`।\n\n**Architecture:** প্রতিটি সার্ভিস ইনস্ট্যান্স শুরুতে etcd থেকে একটা খালি worker id lease নেয় ও নিয়মিত renew করে। ID তৈরি পুরোপুরি local: `id = ((ts - epoch) << 22) | (worker << 12) | seq`।\n\n**Deep dive:** (১) **বিকল্পের তুলনা:** UUIDv4 — coordination নেই কিন্তু 128-bit, র‍্যান্ডম হওয়ায় B-tree index-এ এলোমেলো insert (page split বেশি); **UUIDv7** — সময়ক্রমিক 128-bit, এখন ভালো বিকল্প; DB **ticket server** (দুটো MySQL, একটা বিজোড় আরেকটা জোড় দেয় — Flickr-এর পরিচিত কৌশল); **segment allocation** — DB থেকে একবারে ১,০০০টা ID-র block নিয়ে মেমরি থেকে বিলি (ক্রমিক সংখ্যা চাইলে ভালো)। (২) **Clock পিছানো:** `now < last_ts` হলে ছোট পার্থক্যে (কয়েক ms) অপেক্ষা, বড় হলে error ও alert; NTP-কে slew মোডে চালানো যাতে হঠাৎ লাফ না দেয়। (৩) **Sequence শেষ:** একই ms-এ ৪,০৯৬টা হয়ে গেলে পরের ms পর্যন্ত spin-wait। (৪) **Worker bit ভাগ:** ৫ bit DC + ৫ bit machine — DC অনুযায়ী আলাদা।\n\n**Trade-off:** সময়ক্রমিক ID index-এর জন্য দারুণ, কিন্তু ID থেকে তৈরির সময় ও আনুমানিক হার ফাঁস হয় — পাবলিক URL-এ সরাসরি না দিয়ে আলাদা র‍্যান্ডম slug বা encrypt করা id দেখানো যায়। Embedded library-তে latency শূন্য কিন্তু প্রতিটি ভাষার জন্য library আর worker id ব্যবস্থাপনা লাগে; কেন্দ্রীয় সার্ভিস সহজ কিন্তু network hop ও নির্ভরতা বাড়ে। শুধু k-sorted — দুটো worker-এর ID-র মধ্যে কয়েক ms-এর এদিক-ওদিক থাকতে পারে।\n\n**Failure handling:** (১) etcd সাময়িক বন্ধ → বর্তমান lease মেয়াদ থাকা পর্যন্ত ID দেওয়া চলবে; renew ব্যর্থ হয়ে lease শেষ হলে ID দেওয়া **বন্ধ** (fail-closed) — duplicate-এর চেয়ে error ভালো। (২) Process restart একই ms-এ → শুরুতে ১ ms অপেক্ষা বা `last_ts` ডিস্কে রাখা। (৩) পুরনো worker-এর lease শেষ কিন্তু process এখনো চলছে (GC pause) → renew ব্যর্থ হলে নিজেকেই থামানো (fencing)। (৪) Epoch-এর ৬৯ বছর — নথিভুক্ত রাখুন।',
            },
          ],
        },
        {
          t: 'code',
          lang: 'text',
          code: ' 0 | 41 bits: ms since custom epoch          | 10 bits: worker | 12 bits: sequence\n---+------------------------------------------+-----------------+------------------\n 0 | 00000101101011010010101100101110101011001 | 00011 00101     | 000000000111\n\nid = ((now_ms - EPOCH) << 22) | (worker_id << 12) | sequence\n\nif now_ms < last_ts:  wait (small skew) or raise ClockMovedBackwards\nif now_ms == last_ts: sequence = (sequence + 1) & 4095; if sequence == 0: spin until next ms\nelse:                 sequence = 0\nlast_ts = now_ms',
        },

        { t: 'h', text: 'Example-data: cache নোড পড়ে গেলে DB-র কী হয়' },
        {
          t: 'scenario',
          title: 'ঈদ সেলের সন্ধ্যায় একটা cache shard বন্ধ',
          intro: 'ধরা যাক একটা ই-কমার্স সাইটে ২০টা cache shard, replica নেই। মোট read ৪ লাখ/s, cache hit rate ৯৮%। DB cluster সেকেন্ডে সর্বোচ্চ ১৫ হাজার query নিতে পারে। রাত ৯টায় একটা shard-এর সার্ভার হঠাৎ বন্ধ হয়ে গেল।',
          data: {
            head: ['অবস্থা', 'Cache-এ রিকোয়েস্ট/s', 'Miss rate', 'DB-তে query/s', 'DB-র অবস্থা'],
            rows: [
              ['স্বাভাবিক', '৪,০০,০০০', '২%', '৮,০০০', 'ঠিক আছে (৫৩%)'],
              ['১টা shard বন্ধ (প্রথম মিনিট)', '৪,০০,০০০', '২% + ৫% (ওই shard-এর পুরো অংশ)', '~২৮,০০০', 'সীমার প্রায় দ্বিগুণ — timeout শুরু'],
              ['Client retry যোগ হলে', '৪,০০,০০০', '—', '~৫০,০০০+', 'সম্পূর্ণ ধস'],
              ['Replica promote + lease', '৪,০০,০০০', '~২.৫%', '~১০,০০০', 'চাপে কিন্তু টিকে আছে'],
            ],
            caption: 'সংখ্যাগুলো আমাদের ধরে নেওয়া; ১/২০ = ৫% key হঠাৎ miss হয়',
          },
          steps: [
            'Shard বন্ধ হওয়ায় তার ৫% key-র সব রিকোয়েস্ট (২০,০০০/s) সরাসরি DB-তে গেল — স্বাভাবিক ৮,০০০-এর সাথে যোগ হয়ে ২৮,০০০।',
            'DB ধীর হওয়ায় app timeout দিয়ে retry করল — রিকোয়েস্ট আরো বাড়ল, অন্য shard-এর miss-ও আর সার্ভ হচ্ছে না। এটাই cascading failure।',
            'সমাধান ১: প্রতিটি shard-এ অন্য AZ-এ replica — কয়েক সেকেন্ডে promote, miss প্রায় হয়ই না।',
            'সমাধান ২: lease / request coalescing — একই key-র ১,০০০ miss থেকে DB-তে যায় মাত্র ১টা query।',
            'সমাধান ৩: DB-র সামনে concurrency limit আর retry-তে exponential backoff + jitter, যাতে retry ঝড় না হয়।',
          ],
          result: 'Replica ছাড়া একটা নোড হারানো মানে শুধু ৫% miss নয় — সেটা DB-কে ধসিয়ে পুরো সাইট বন্ধ করতে পারে। Cache “ঐচ্ছিক” হলেও তার ক্ষমতা পরিকল্পনা DB-র ক্ষমতার সাথে মিলিয়ে করতে হয়।',
        },

        {
          t: 'when',
          title: 'কখন Dynamo-ধাঁচের masterless (AP) key-value store বেছে নেবেন',
          use: [
            { s: 'Shopping cart, session, user preference — partition-এর সময়ও লেখা নিতে হবে', why: 'এখানে “লেখা প্রত্যাখ্যান” ইউজারের কাছে বেশি খারাপ; পরে merge করা যায় (cart-এ দুটো আইটেম যোগ হলে union)।' },
            { s: 'বিশাল write throughput, access শুধু key দিয়ে (IoT sensor, activity log)', why: 'Masterless ring-এ যেকোনো নোড লিখতে পারে আর LSM write-কে sequential করে — নোড যোগ করে প্রায় রৈখিকভাবে scale হয়।' },
            { s: 'একাধিক region-এ local latency-তে লেখা দরকার', why: 'প্রতি region-এ local quorum (LOCAL_QUORUM) দিয়ে লেখা, region-এর মধ্যে async replication।' },
            { s: 'কোনো একটা নোডও বিশেষ নয় এমন সহজ অপারেশন চান', why: 'Leader election নেই, তাই leader failover-এর সময় write বন্ধ থাকার সমস্যাও নেই।' },
          ],
          avoid: [
            { s: 'টাকার ব্যালান্স, স্টক সংখ্যা, distributed lock', why: 'Concurrent লেখায় LWW একটা লেখা নীরবে হারায়; এখানে linearizable store (Raft-ভিত্তিক বা SQL transaction) দরকার।' },
            { s: 'অনেক ধরনের query — join, filter, aggregation', why: 'KV store শুধু key দিয়ে খোঁজে; প্রতিটি নতুন query-র জন্য নতুন টেবিল/denormalization লাগবে। SQL বা search engine ভালো।' },
            { s: 'ডেটা কয়েকশো GB, ট্রাফিক মাঝারি', why: 'একটা ভালো PostgreSQL + replica সহজ, সস্তা ও বেশি নমনীয়। Distributed store-এর অপারেশন খরচ তখন অপ্রয়োজনীয়।' },
            { s: 'Read-after-write সবসময় লাগবে কিন্তু টিম quorum বোঝে না', why: 'R=1/W=1 ডিফল্টে রেখে দিলে “এইমাত্র সেভ করলাম, দেখাচ্ছে না” বাগ আসবে।' },
          ],
        },
        {
          t: 'decide',
          title: 'ডেটা store বেছে নিন',
          situation: 'একটা ফুড ডেলিভারি অ্যাপ প্রতিটি ইউজারের **cart** রাখবে। দৈনিক ৩০ লাখ সক্রিয় ইউজার, peak-এ cart আপডেট ৩০ হাজার/s, তিনটা AZ। শর্ত: AZ বন্ধ হলেও “Add to cart” কাজ করবে; দুটো ডিভাইস থেকে একসাথে যোগ করা আইটেম হারানো যাবে না। কোন store?',
          options: [
            { label: 'একটা PostgreSQL primary, অন্য AZ-এ sync replica', ok: false, why: 'Primary-র AZ বন্ধ হলে failover-এর সময় (কয়েক সেকেন্ড থেকে মিনিট) লেখা বন্ধ; ৩০ হাজার write/s-এ এক primary-ও চাপে।' },
            { label: 'Dynamo-ধাঁচের AP store (DynamoDB/Cassandra), cart-কে আইটেমের set হিসেবে রেখে conflict-এ union merge', ok: true, why: 'যেকোনো AZ থেকে লেখা যায়, আর দুই ডিভাইসের concurrent যোগ merge হয় — আইটেম হারায় না। (মুছে ফেলা আইটেম ফিরে আসার ঝুঁকি থাকে, তাই remove-কে আলাদা tombstone হিসেবে রাখা।)' },
            { label: 'শুধু Redis, replica ছাড়া', ok: false, why: 'নোড পড়লে cart হারায়; cart ব্যবসার জন্য গুরুত্বপূর্ণ (রূপান্তর হার)।' },
            { label: 'Cassandra, কিন্তু LWW দিয়ে পুরো cart একটা blob হিসেবে overwrite', ok: false, why: 'দুই ডিভাইস একসাথে লিখলে পরের timestamp-ওয়ালা blob আগেরটা মুছে দেবে — একটা আইটেম নীরবে হারাবে।' },
          ],
        },
        {
          t: 'decide',
          title: 'ID কৌশল বেছে নিন',
          situation: 'একটা পেমেন্ট সার্ভিস প্রতিটি লেনদেনের জন্য ID বানাবে। দিনে ২ কোটি লেনদেন, ID ইউজারের SMS-এ দেখানো হয় এবং কাস্টমার কেয়ারে মুখে বলা হয়। Primary key হিসেবে PostgreSQL-এ B-tree index। কোনটা সবচেয়ে ভালো?',
          options: [
            { label: 'UUIDv4 — primary key আর SMS দুই জায়গাতেই', ok: false, why: '৩৬ অক্ষরের র‍্যান্ডম স্ট্রিং মুখে বলা প্রায় অসম্ভব; র‍্যান্ডম insert B-tree-তে page split বাড়ায়।' },
            { label: 'Snowflake-ধাঁচের 64-bit ID primary key হিসেবে, আর ইউজারকে দেখানোর জন্য আলাদা ছোট alphanumeric transaction code', ok: true, why: 'Index-এর জন্য সময়ক্রমিক 8-byte ID দারুণ; ইউজারের জন্য ১০ অক্ষরের পড়া-যোগ্য কোড (uniqueness চেকসহ) — ভেতরের হার ও সংখ্যা ফাঁস হয় না।' },
            { label: 'একটা কেন্দ্রীয় DB sequence, প্রতিটি লেনদেনে এক call', ok: false, why: 'SPOF ও bottleneck; আর ক্রমিক সংখ্যা দেখে প্রতিযোগী দৈনিক লেনদেন সংখ্যা আন্দাজ করতে পারে।' },
            { label: 'Timestamp (ms) নিজেই ID হিসেবে', ok: false, why: 'একই ms-এ শত শত লেনদেন হয় — duplicate নিশ্চিত।' },
          ],
        },
      ],
      deep: [
        { t: 'h', text: 'ইন্টারভিউয়ারের follow-up প্রশ্ন ও মডেল উত্তর' },
        {
          t: 'p',
          text: 'প্রথম ২০–২৫ মিনিটে high-level ডিজাইন দাঁড় করানোর পর ইন্টারভিউয়ার সাধারণত একটা-দুটো জায়গায় গভীরে খোঁড়েন। নিচের প্রশ্নগুলো এই চার সমস্যায় সবচেয়ে বেশি আসে। উত্তর পড়ার আগে নিজে ২ মিনিট ভাবুন।',
        },
        { t: 'h3', text: 'Key-Value Store — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'R=2, W=2, N=3 — তবুও কি পুরনো মান পড়া সম্ভব?', a: 'হ্যাঁ, কয়েকটা ক্ষেত্রে। (১) **Sloppy quorum**: নোড বন্ধ থাকায় লেখা preference list-এর বাইরের নোডে গেলে R আর W-এর সেট আর overlap না-ও করতে পারে। (২) LWW-তে clock skew থাকলে “নতুন” লেখাকে পুরনো ভেবে বাদ দিতে পারে। (৩) W ব্যর্থ হলেও (১টা নোডে লেখা হয়ে) ক্লায়েন্ট error পায়, কিন্তু সেই আংশিক লেখা পরে ছড়িয়ে যায়। তাই quorum = “সাধারণত” strong, linearizable নয়।' },
            { q: 'নতুন নোড যোগ করলে ঠিক কী কী ঘটে?', a: 'নতুন নোড ring-এ তার virtual token-গুলো নেয় এবং gossip-এ ঘোষণা দেয়। যেসব range এখন তার, সেগুলোর বর্তমান মালিকরা SSTable stream করে পাঠায়। Streaming চলাকালীন নতুন লেখা দুই জায়গাতেই যায় (পুরনো ও নতুন owner), যাতে কিছু না হারায়। Streaming শেষ হলে পুরনো owner-রা ওই range মুছে ফেলে (cleanup)। Virtual node থাকায় চাপ অনেক নোডে ভাগ হয়।' },
            { q: 'Vector clock অনেক বড় হয়ে যায় না?', a: 'হ্যাঁ, অনেক আলাদা coordinator লিখলে vector-এ অনেক entry জমে। Dynamo-র প্রকাশিত পেপারে বলা হয়েছিল একটা সীমা (যেমন ১০টা entry) ছাড়ালে সবচেয়ে পুরনো entry ফেলে দেওয়া হয় — এতে মাঝে মাঝে ভুল conflict দেখা দিতে পারে কিন্তু বাস্তবে বিরল। বিকল্প হলো dotted version vector বা শুধু replica-ভিত্তিক clock।' },
            { q: 'Compaction-এর জন্য read latency মাঝে মাঝে লাফ দেয় — কী করবেন?', a: 'Compaction I/O throttle করা (MB/s সীমা), compaction strategy বেছে নেওয়া (write-heavy-তে size-tiered, read-heavy-তে leveled), Bloom filter-এর false positive rate কমানো, আর p99 নজরে রেখে compaction-কে কম ব্যস্ত সময়ে ঠেলা। Speculative retry-ও কাজে লাগে: একটা replica ধীর হলে কয়েক ms পর আরেকটায় একই read পাঠানো।' },
          ],
        },
        { t: 'h3', text: 'Message Queue — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Partition সংখ্যা পরে বাড়ালে কী সমস্যা?', a: '`hash(key) % partitions` বদলে যায়, তাই একই key-র নতুন মেসেজ অন্য partition-এ যেতে পারে — পুরনো আর নতুন মেসেজের মধ্যে ক্রম ভেঙে যায়। তাই শুরুতেই ভবিষ্যতের throughput ধরে partition সংখ্যা ঠিক করা হয় (যেমন consumer সংখ্যার কয়েক গুণ)। একান্ত বাড়াতে হলে নতুন topic বানিয়ে migrate করা, বা ক্রম যেখানে জরুরি নয় সেখানেই বাড়ানো।' },
            { q: 'Exactly-once কি সত্যিই সম্ভব?', a: 'Queue-এর ভেতরে (produce → topic → consume-transform-produce) হ্যাঁ — idempotent producer আর transaction দিয়ে। কিন্তু বাইরের side effect (SMS পাঠানো, অন্য DB-তে লেখা) থাকলে end-to-end exactly-once মানে আসলে **at-least-once delivery + idempotent processing**: প্রতিটি মেসেজের একটা unique id, আর consumer আগে দেখেছে কিনা চেক করে (dedupe টেবিল বা DB-তে unique constraint)।' },
            { q: 'একটা consumer ধীর হলে পুরো group আটকে যায় কেন, আর কী করবেন?', a: 'একটা partition একজন consumer পায় এবং ক্রমে প্রসেস হয়, তাই সেই partition-এর lag বাড়ে। কারণ খুঁজুন: hot key (একটা partition-এ বেশি মেসেজ) হলে key ডিজাইন বদলান; ধীর downstream হলে consumer-এর ভেতরে key-ভিত্তিক parallel worker pool (ক্রম শুধু key-র মধ্যে রাখা); poison message হলে DLQ। Rebalance বারবার হলে `max.poll.interval` আর heartbeat সেটিং দেখুন।' },
            { q: 'SQS-এর মতো queue আর Kafka-র মতো log — কখন কোনটা?', a: 'Queue (SQS/RabbitMQ): প্রতিটি মেসেজ আলাদাভাবে ack, visibility timeout, প্রতি মেসেজে retry/delay — কাজ বিলি (job queue) ও অসম প্রসেসিং সময়ে ভালো, ক্রম দুর্বল। Log (Kafka): replay করা যায়, অনেক group একই ডেটা পড়ে, partition-এ কঠোর ক্রম, বিশাল throughput — event streaming, CDC, analytics-এ ভালো। প্রতি মেসেজ retry log-এ কষ্টকর, তাই retry topic লাগে।' },
          ],
        },
        { t: 'h3', text: 'Distributed Cache — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'DB আপডেটের পর cache delete করলাম, তবু stale মান থেকে গেল — কীভাবে সম্ভব?', a: 'ক্লাসিক race: রিকোয়েস্ট A miss পেয়ে DB থেকে পুরনো মান পড়ল → এর মধ্যে B DB আপডেট করে cache delete করল → তারপর A পুরনো মান cache-এ set করল। এখন TTL শেষ না হওয়া পর্যন্ত stale। সমাধান: lease token (delete হলে token বাতিল, A-র set প্রত্যাখ্যাত), অথবা delete-এর কিছু পরে আবার delete (delayed double delete), অথবা CDC (DB-র binlog থেকে invalidation) — আর সবসময় একটা যুক্তিসঙ্গত TTL।' },
            { q: 'Redis Cluster-এ multi-key অপারেশন (MGET) কেন সমস্যা?', a: 'Key-গুলো আলাদা slot/নোডে থাকলে এক অপারেশনে হয় না — client-কে ভাগ করে কয়েকটা নোডে পাঠাতে হয়। একসাথে লাগে এমন key-গুলোকে একই slot-এ রাখতে **hash tag** ব্যবহার করা যায়: `{user:42}:cart` আর `{user:42}:profile` — শুধু বন্ধনীর অংশ hash হয়। কিন্তু অতিরিক্ত ব্যবহার করলে hot slot তৈরি হয়।' },
            { q: 'LRU না LFU?', a: 'LRU সাম্প্রতিক ব্যবহার দেখে — হঠাৎ একটা বড় scan (যেমন রাতের রিপোর্ট সব key একবার পড়ল) পুরো cache থেকে আসল জনপ্রিয় key সরিয়ে দিতে পারে। LFU ব্যবহারের ঘনত্ব দেখে, তাই scan-এ টেকে, কিন্তু একসময়ের জনপ্রিয় এখন-অব্যবহৃত key আটকে থাকতে পারে (তাই decay লাগে)। Redis দুটোই approximated ভাবে দেয় (নমুনা নিয়ে)। Workload-এ স্থায়ী জনপ্রিয় key থাকলে LFU, পরিবর্তনশীল হলে LRU।' },
            { q: 'Cache-কে কি persistent (Redis AOF) করে source of truth বানানো যায়?', a: 'Redis AOF/RDB আছে, কিন্তু replication async — primary পড়ে গেলে replica-তে শেষ কিছু লেখা না-ও থাকতে পারে। তাই ছোটখাটো জিনিস (rate limit কাউন্টার, leaderboard) চলে, কিন্তু অর্ডার বা টাকার মতো জিনিসে নয়। সেগুলোর জন্য টেকসই DB, cache শুধু তার সামনে।' },
          ],
        },
        { t: 'h3', text: 'ID Generator — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Snowflake ID কি কঠোরভাবে বাড়তে থাকে?', a: 'একটা worker-এর মধ্যে হ্যাঁ (ঘড়ি পিছিয়ে না গেলে)। কিন্তু সব worker মিলিয়ে নয় — worker ১-এর ঘড়ি ২ ms এগিয়ে থাকলে তার ID worker ২-এর পরে তৈরি ID-র চেয়ে বড় হতে পারে। তাই একে বলে k-sorted বা roughly ordered। কঠোর global ক্রম লাগলে একটা single sequencer (consensus বা একটা leader) লাগবে — সেটা throughput-এ সীমা টানে।' },
            { q: 'Kubernetes-এ pod বারবার আসে যায় — ১০ bit worker id কি শেষ হয়ে যাবে না?', a: 'Worker id স্থায়ীভাবে বরাদ্দ না করে **lease** দিয়ে দিন: pod শুরুতে খালি id নেয়, TTL সহ renew করে, মরলে lease শেষ হয়ে id আবার খালি হয়। শুধু খেয়াল রাখতে হবে lease শেষ হওয়ার পর পুরনো id অন্তত কয়েক সেকেন্ড পরে আবার দেওয়া হোক (ঘড়ির পার্থক্য পার হওয়া পর্যন্ত)। ১,০২৪টার বেশি একসাথে লাগলে sequence থেকে bit কমিয়ে worker-এ দিন।' },
            { q: 'Database sharding-এ ID-তে shard তথ্য রাখা কি ভালো?', a: 'রাখা যায় — Instagram-এর প্রকাশিত পুরনো ব্লগে ID-র মধ্যে logical shard id রাখার কথা আছে, যাতে ID দেখেই কোন shard-এ খুঁজতে হবে বোঝা যায়। সুবিধা: lookup টেবিল লাগে না। অসুবিধা: পরে shard সরাতে গেলে ID বদলানো যায় না, তাই physical নয়, **logical** shard (হাজারো ছোট) রাখতে হয় যেগুলো physical সার্ভারে map হয়।' },
          ],
        },
        {
          t: 'solved',
          company: 'Amazon',
          year: '২০০৭',
          title: 'Dynamo — shopping cart কখনো যেন লেখা প্রত্যাখ্যান না করে',
          problem: 'ব্যস্ত সময়ে (যেমন ছুটির মৌসুম) Amazon-এর shopping cart-এর মতো সার্ভিসকে সার্ভার, network বা পুরো data center সমস্যার মধ্যেও “Add to cart” চালু রাখতে হতো।',
          impact: 'Cart-এ আইটেম যোগ না হওয়া মানে সরাসরি বিক্রি হারানো; প্রচলিত RDBMS-এর consistency-কেন্দ্রিক failover এই availability লক্ষ্য পূরণ করছিল না।',
          solution: 'প্রকাশিত Dynamo পেপার অনুযায়ী: consistent hashing ও virtual node দিয়ে partitioning, N টা replica, sloppy quorum ও hinted handoff, vector clock দিয়ে version এবং conflict হলে অ্যাপ্লিকেশন-স্তরে merge (cart-এর union), Merkle tree দিয়ে anti-entropy, আর gossip দিয়ে membership।',
          result: 'পেপারটি পরে Cassandra, Riak, Voldemort-এর মতো অনেক সিস্টেমের নকশায় প্রভাব ফেলে। একটা পরিচিত পার্শ্বফল: merge-এ মুছে ফেলা আইটেম কখনো কখনো cart-এ ফিরে আসতে পারত — availability-র বিনিময়ে নেওয়া সচেতন trade-off।',
          concepts: ['consistent hashing', 'quorum', 'vector clock', 'hinted handoff', 'Merkle tree', 'gossip'],
        },
        {
          t: 'solved',
          company: 'Facebook (Meta)',
          year: '২০১৩',
          title: 'Memcache-এ stale set আর thundering herd',
          problem: 'বিশাল memcached স্তরে দুটো সমস্যা: concurrent আপডেটের কারণে পুরনো মান cache-এ বসে যাওয়া (stale set), আর জনপ্রিয় key মুছে গেলে একসাথে অনেক রিকোয়েস্ট DB-তে যাওয়া (thundering herd)।',
          impact: 'Stale ডেটা ইউজারকে ভুল জিনিস দেখায়; herd ডাটাবেসকে অতিরিক্ত চাপে ফেলে।',
          solution: 'NSDI ২০১৩-তে প্রকাশিত “Scaling Memcache at Facebook” পেপারে **lease** ধারণা বর্ণিত: miss-এ client একটা lease token পায়, delete হলে token বাতিল হয় তাই পুরনো set প্রত্যাখ্যাত; আর একটা key-র জন্য নির্দিষ্ট সময়ে একটাই token দেওয়া হয়, বাকিরা একটু অপেক্ষা করে। মৃত সার্ভারের লোড নিতে ছোট “gutter” pool, আর mcrouter-এর মতো proxy।',
          result: 'পেপার অনুযায়ী lease DB query-র peak হার উল্লেখযোগ্যভাবে কমায়। এই কৌশলগুলো এখন distributed cache ডিজাইনের মানক আলোচনা।',
          concepts: ['cache-aside', 'lease', 'thundering herd', 'gutter pool', 'invalidation'],
        },
        {
          t: 'solved',
          company: 'Twitter',
          year: '২০১০',
          title: 'Snowflake — MySQL থেকে সরে গিয়ে ID কোথা থেকে আসবে',
          problem: 'Tweet-এর storage MySQL থেকে distributed store-এ সরানোর সময় auto-increment ID আর পাওয়া যাচ্ছিল না, অথচ ID-কে মোটামুটি সময়ক্রমে সাজানো ও 64-bit রাখা দরকার ছিল।',
          impact: 'কেন্দ্রীয় ID সার্ভার হলে প্রতিটি tweet-এ একটা bottleneck ও SPOF।',
          solution: 'প্রকাশ্য তথ্য অনুযায়ী Snowflake: ৪১ bit ms timestamp, ১০ bit machine id, ১২ bit sequence — প্রতিটি নোড স্বাধীনভাবে ID বানায়, machine id ZooKeeper দিয়ে বরাদ্দ।',
          result: 'এই layout পরে অনেক কোম্পানি ও ওপেন সোর্স প্রকল্প (Discord-এর ID, Sonyflake ইত্যাদি) বিভিন্ন রূপে গ্রহণ করে।',
          concepts: ['Snowflake', 'k-sorted ID', 'clock skew', 'ZooKeeper'],
        },
        { t: 'sim', name: 'quorum' },
        { t: 'h', text: 'স্কোরিং রুব্রিক — ইন্টারভিউয়ার যেভাবে মূল্যায়ন করেন' },
        {
          t: 'table',
          head: ['দিক', 'দুর্বল (No hire)', 'ভালো (Hire)', 'চমৎকার (Strong hire)'],
          rows: [
            ['Requirements', 'সরাসরি ডিজাইনে ঝাঁপ; consistency/ordering জিজ্ঞেস করেননি', 'Value size, R/W অনুপাত, ordering, delivery guarantee জিজ্ঞেস করেছেন', 'কোনটা scope-এর বাইরে তা স্পষ্ট বলেছেন (range query, transaction) ও কেন'],
            ['Estimation', 'সংখ্যা নেই, বা সংখ্যা দিয়েছেন কিন্তু ডিজাইনে ব্যবহার করেননি', 'নোড সংখ্যা, storage, throughput হিসাব', 'বুঝেছেন কোন সংখ্যা আসল চালক (MQ-তে storage, cache-এ hot key-র NIC)'],
            ['Partitioning', '“Hash করে ভাগ করব” — নোড যোগে কী হয় জানেন না', 'Consistent hashing / hash slot, virtual node', 'Rebalancing-এর সময় লেখা কোথায় যায়, hot partition কীভাবে সামলাবেন'],
            ['Replication ও consistency', 'Replica আছে বলেছেন, অমিল হলে কী হয় বলেননি', 'Quorum R+W>N, leader/ISR, read repair', 'Sloppy quorum-এর সীমা, LWW-এর ক্ষতি, linearizable বনাম eventual কোথায় লাগে'],
            ['Failure handling', 'শুধু “replica আছে”', 'নোড, AZ, consumer crash, clock skew আলাদা করে', 'Cascading failure (miss ঝড়, retry ঝড়), fencing, fail-open বনাম fail-closed যুক্তিসহ'],
            ['Trade-off', 'একটা পথকে “সেরা” বলেছেন', 'বিকল্প উল্লেখ করেছেন', 'প্রতিটি সিদ্ধান্তে কী ছাড়লেন তা নিজে থেকে বলেছেন এবং requirement-এর সাথে যুক্ত করেছেন'],
            ['যোগাযোগ', 'নীরবে আঁকেন বা বিক্ষিপ্ত', 'কাঠামো মেনে এগিয়েছেন', 'ইন্টারভিউয়ারের ইঙ্গিত ধরে ঠিক জায়গায় গভীরে গেছেন, সময় নিয়ন্ত্রণে'],
          ],
          caption: 'Infrastructure সমস্যায় “partitioning, replication, failure” এই তিন সারিতে দুর্বল হলে বাকিগুলো ভালো হলেও সাধারণত senior লেভেলে উত্তীর্ণ হওয়া কঠিন',
        },
        {
          t: 'note',
          kind: 'info',
          title: 'সংযোগ',
          text: 'Consistent hashing ও quorum (লেভেল ৩), Kafka ও idempotency (লেভেল ৪), Raft, clock ও gossip (লেভেল ৫), Snowflake ও ID কৌশল (লেভেল ৭) — এই সেটে সবগুলো একসাথে প্রয়োগ হলো।',
        },
      ],
      interview: [
        { q: 'Distributed KV store-এ consistent hashing কেন, সাধারণ `hash % N` কেন নয়?', a: '`hash % N`-এ N বদলালে প্রায় সব key-র নোড বদলে যায় — একটা নোড যোগ করলেই প্রায় পুরো ডেটা সরাতে হয়। Consistent hashing-এ key ও নোড দুটোই একটা ring-এ, key তার পরের নোডে যায়; নোড যোগ হলে শুধু পাশের range সরে, গড়ে ~1/N ডেটা। Virtual node দিয়ে প্রতিটি physical নোড ring-এ অনেক জায়গায় বসে, তাই লোড সমান হয় এবং নোড যোগ-বাদের চাপ অনেকের মধ্যে ভাগ হয়।' },
        { q: 'Quorum-এ R আর W কীভাবে বেছে নেবেন?', a: 'R + W > N হলে read আর write সেট overlap করে, তাই read সর্বশেষ সফল লেখা দেখে। Read-heavy workload-এ R=1, W=N (read দ্রুত, কিন্তু একটা নোড বন্ধ হলে write ব্যর্থ); write-heavy-তে W=1, R=N। সাধারণ ভারসাম্য N=3, R=2, W=2 — একটা নোড বন্ধ থাকলেও দুটোই চলে। Latency সবচেয়ে জরুরি আর stale চলে এমন জায়গায় R=1, W=1।' },
        { q: 'Kafka disk-এ লিখেও এত দ্রুত কেন?', a: 'শুধু ফাইলের শেষে append হয় — sequential write, যেটা HDD-তেও শত MB/s। OS page cache-এ রেখে consumer প্রায়ই মেমরি থেকেই পড়ে। `sendfile` দিয়ে zero-copy — ডেটা user space-এ না এনে সরাসরি disk থেকে socket-এ। আর producer-এ batching ও compression network ও disk দুটোর খরচ কমায়। Broker প্রতিটি মেসেজের অবস্থা রাখে না, consumer নিজের offset রাখে।' },
        { q: 'Cache stampede আর hot key-র পার্থক্য কী, সমাধান কী?', a: 'Stampede: একটা জনপ্রিয় key expire বা delete হওয়ার মুহূর্তে বহু রিকোয়েস্ট একসাথে miss পেয়ে DB-তে যায় — সমস্যা DB-র। সমাধান lease/single-flight, early probabilistic refresh, stale-while-revalidate। Hot key: key cache-এ আছে কিন্তু তার read এত বেশি যে একটা cache নোডের CPU বা NIC সীমা ছাড়ায় — সমস্যা cache নোডের। সমাধান app-এ local L1 cache, বা key-কে কয়েকটা কপিতে ভাগ করে আলাদা নোডে রাখা।' },
        { q: 'Snowflake ID-তে ঘড়ি পিছিয়ে গেলে কী করবেন?', a: 'Generator শেষ ব্যবহৃত timestamp মনে রাখে। বর্তমান সময় তার চেয়ে কম হলে পার্থক্য ছোট (কয়েক ms) হলে সেই সময় পর্যন্ত অপেক্ষা করে, বড় হলে ID দেওয়া বন্ধ করে error ও alert দেয় — duplicate ID-র চেয়ে সাময়িক error অনেক ভালো। প্রতিরোধ হিসেবে NTP-কে slew মোডে চালানো (ধীরে ঠিক করে, হঠাৎ লাফ দেয় না)।' },
        { q: 'Message queue-এ at-least-once হলে duplicate কীভাবে সামলাবেন?', a: 'প্রতিটি মেসেজে একটা unique id (বা ব্যবসায়িক key, যেমন order_id + event_type) রাখুন। Consumer প্রসেস করার আগে dedupe store-এ চেক করে, অথবা প্রসেসিং নিজেই idempotent — যেমন `INSERT ... ON CONFLICT DO NOTHING`, বা “স্ট্যাটাস = paid করো” (দুবার করলেও একই ফল)। Offset commit প্রসেসিং-এর **পরে**, যাতে crash হলে মেসেজ হারায় না, বড়জোর আবার আসে।' },
        { q: 'Masterless (Dynamo) বনাম leader-ভিত্তিক (Raft) store — কোনটা কখন?', a: 'Masterless: যেকোনো নোড লেখা নেয়, partition-এ available, failover বিরতি নেই — কিন্তু conflict হয়, consistency eventual/tunable। Leader-ভিত্তিক: প্রতিটি partition-এ একটা leader সব write ক্রমে সাজায়, linearizable, conflict নেই — কিন্তু leader বদলের সময় কয়েক সেকেন্ড write বন্ধ এবং minority partition লিখতে পারে না। Cart/session/log-এ masterless; lock, config, ব্যালান্স, metadata-তে Raft।' },
      ],
      takeaways: [
        'Infrastructure ডিজাইনে প্রতিটি উপাদানের জন্য তিন প্রশ্ন: ডেটা কোথায় (partitioning), কয়টা কপি (replication), কপি অমিল হলে কী (consistency)',
        'KV store: consistent hashing + virtual node, N=3 AZ-aware replica, R+W>N, hinted handoff, Merkle anti-entropy, LSM storage',
        'Message queue: partition = append-only log, ISR + acks=all, consumer নিজের offset রাখে; duplicate আসবেই, তাই consumer idempotent',
        'Distributed cache: সমস্যা নোডের ভেতরে নয়, বাইরে — stampede (lease), hot key (L1/কপি), নোড পড়লে DB-কে miss ঝড় থেকে রক্ষা',
        'ID generator: timestamp + worker + sequence, worker id lease-এ, ঘড়ি পিছালে অপেক্ষা বা fail-closed',
      ],
      quiz: [
        {
          q: 'N=3 replica-র একটা KV store-এ কোন R, W সমন্বয় read-এ সর্বশেষ সফল লেখা দেখার নিশ্চয়তা দেয় (sloppy quorum ছাড়া)?',
          options: ['R=1, W=1', 'R=1, W=2', 'R=2, W=2', 'R=1, W=1 আর read repair'],
          answer: 2,
          why: 'R + W > N হতে হবে: ২ + ২ = ৪ > ৩, তাই read আর write সেট অন্তত একটা নোডে মেলে।',
        },
        {
          q: 'Kafka-ধাঁচের queue-তে একই order-এর সব ইভেন্ট ক্রমে পেতে কী করবেন?',
          options: ['Topic-এ একটাই partition রাখব', 'order_id-কে message key বানাব, যাতে একই partition-এ যায়', 'Consumer-এ timestamp দিয়ে sort করব', 'acks=0 দেব'],
          answer: 1,
          why: 'Ordering শুধু partition-এর মধ্যে নিশ্চিত। একই key একই partition-এ গেলে ক্রম থাকে, আর অন্য order-গুলো অন্য partition-এ parallel চলে।',
        },
        {
          q: 'Producer `acks=all` দিয়েছে কিন্তু `min.insync.replicas=1`। Leader একা ISR-এ থাকা অবস্থায় লিখে ack দিয়ে মারা গেল। কী হতে পারে?',
          options: ['কিছুই হবে না', 'Ack-করা মেসেজ হারাতে পারে, কারণ আর কোনো কপি ছিল না', 'Producer আপনাআপনি আবার পাঠাবে', 'Consumer duplicate পাবে'],
          answer: 1,
          why: 'acks=all মানে “সব ISR” — ISR-এ শুধু leader থাকলে সেটা আসলে একটা কপি। তাই min.insync.replicas=2 রাখা হয়।',
        },
        {
          q: 'Cache-aside pattern-এ DB আপডেটের পর cache-এ নতুন মান **set** না করে **delete** করা কেন ভালো?',
          options: ['Delete দ্রুত', 'দুটো concurrent আপডেট উল্টো ক্রমে set করলে cache-এ পুরনো মান থেকে যেতে পারে; delete করলে পরের read DB থেকে তাজা মান আনে', 'Set করলে মেমরি বেশি লাগে', 'Redis set সাপোর্ট করে না'],
          answer: 1,
          why: 'Write A ও B-র DB আপডেট A→B ক্রমে, কিন্তু cache set B→A ক্রমে হলে cache-এ A-র পুরনো মান। Delete এই race অনেকটা কমায় (পুরোপুরি নয় — তাই lease ও TTL)।',
        },
        {
          q: 'Snowflake layout-এ (৪১ bit timestamp, ১০ bit worker, ১২ bit sequence) একটা worker প্রতি মিলিসেকেন্ডে সর্বোচ্চ কতটা ID দিতে পারে?',
          options: ['১,০২৪', '৪,০৯৬', '৬৫,৫৩৬', 'সীমাহীন'],
          answer: 1,
          why: '১২ bit = ২^১২ = ৪,০৯৬। শেষ হলে পরের ms পর্যন্ত অপেক্ষা।',
        },
        {
          q: '২০টা cache shard (replica নেই), hit rate ৯৮%, মোট ৪ লাখ read/s। একটা shard মারা গেলে DB-তে আনুমানিক কত query/s যাবে?',
          options: ['~৮,০০০', '~১২,০০০', '~২৮,০০০', '~৪,০০,০০০'],
          answer: 2,
          why: 'স্বাভাবিক miss ৮,০০০ + মৃত shard-এর পুরো অংশ (৪ লাখ ÷ ২০ = ২০,০০০) ≈ ২৮,০০০ — retry যোগ হলে আরো বেশি।',
        },
        {
          q: 'Dynamo-ধাঁচের store-এ নোড কয়েক মিনিট বন্ধ থাকলে তার জন্য আসা লেখা হারানো এড়ানো হয় কীভাবে?',
          options: ['Two-phase commit', 'Hinted handoff — অন্য নোড লেখা ধরে রাখে, ফিরলে ফেরত দেয়', 'লেখা প্রত্যাখ্যান করা', 'Leader election'],
          answer: 1,
          why: 'Sloppy quorum-এ অস্থায়ী নোড “hint” সহ লেখা রাখে; মূল নোড ফিরলে পাঠিয়ে দেয়। স্থায়ী অমিল পরে Merkle anti-entropy মেলায়।',
        },
      ],
    },
    {
      id: 'practice-problems-5',
      after: 'practice-problems-3',
      title: 'প্র্যাকটিস সেট ৫: Food Delivery, Booking, Online Judge, Live Comments',
      summary: 'Foodpanda-র rider assignment, হোটেল/ফ্লাইটের double booking ঠেকানো, Codeforces-এর মতো নিরাপদ code judge আর BPL ফাইনালে ২০ লাখ দর্শকের live comment',
      minutes: 55,
      tags: ['practice', 'interview', 'marketplace', 'realtime', 'concurrency'],
      stage: 'advanced',
      blocks: [
        { t: 'h', text: 'এই সেটে কী অনুশীলন হবে' },
        {
          t: 'p',
          text: 'এই চারটি সমস্যা চারটি ভিন্ন ধরনের কঠিনতা শেখায়: **matching ও optimization** (কোন rider কোন অর্ডার নেবে), **সীমিত inventory-তে concurrency** (একটা রুম দুজনকে বিক্রি নয়), **untrusted code নিরাপদে চালানো** (code judge), আর **বিশাল fan-out** (এক comment ২০ লাখ স্ক্রিনে)। প্রতিটির রূপরেখায় requirements, estimation, API, data model, architecture, deep dive, trade-off ও failure handling আছে।',
        },
        {
          t: 'note',
          kind: 'tip',
          title: 'Product সমস্যায় “কঠিন অংশ” খুঁজে বের করুন',
          text: 'Foodpanda-র ৮০% ডিজাইন সাধারণ CRUD — রেস্টুরেন্ট তালিকা, মেনু, অর্ডার। ইন্টারভিউতে সময় নষ্ট না করে প্রথম ১০ মিনিটের মধ্যে বলুন: “এই সিস্টেমের আসল কঠিন অংশ X, আমি সেখানে বেশি সময় দেব।” এখানে X = rider assignment ও ETA; booking-এ X = concurrent hold; judge-এ X = sandbox; live comment-এ X = fan-out।',
        },

        { t: 'h', text: 'সমস্যা ১: Foodpanda-র মতো Food Delivery (rider assignment সহ)' },
        {
          t: 'p',
          text: 'একটা food delivery প্ল্যাটফর্ম ডিজাইন করুন: কাস্টমার কাছের রেস্টুরেন্ট দেখে অর্ডার দেয় (COD বা bKash), রেস্টুরেন্ট অর্ডার গ্রহণ করে রান্না শুরু করে, সিস্টেম একজন rider বেছে দেয়, rider খাবার তুলে কাস্টমারের কাছে পৌঁছে দেয়, আর কাস্টমার পুরো সময় লাইভ লোকেশন ও ETA দেখে। ঢাকায় ইফতারের আগের এক ঘণ্টা সবচেয়ে বড় peak।',
        },
        {
          t: 'list',
          items: [
            'দিনে কত অর্ডার? Peak ঘণ্টায় মোট অর্ডারের কত শতাংশ?',
            'কতজন rider একসাথে অনলাইন? লোকেশন কত ঘন ঘন পাঠায়?',
            'Rider কি অর্ডার প্রত্যাখ্যান করতে পারে? একজন rider কি একসাথে দুটো অর্ডার নিতে পারে (stacking)?',
            'খাবার তৈরি হওয়ার আগেই rider পৌঁছে গেলে সময় নষ্ট — এটা কি অপ্টিমাইজ করতে হবে?',
            'বৃষ্টিতে rider কমে গেলে সিস্টেম কী করবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'Ride hailing (সেট ১) থেকে মূল পার্থক্য: এখানে তিন পক্ষ (কাস্টমার, রেস্টুরেন্ট, rider) আর একটা **রান্নার সময়**। Rider-কে সবচেয়ে কাছের বলে সাথে সাথে পাঠালে সে রেস্টুরেন্টে ১৫ মিনিট বসে থাকবে। Rider যেন ঠিক খাবার তৈরির সময় পৌঁছায় — অর্থাৎ **dispatch-এর সময়টাও** একটা সিদ্ধান্ত।' },
            { q: 'হিন্ট ২', a: 'প্রতিটি অর্ডারের জন্য আলাদাভাবে “সবচেয়ে কাছের rider” (greedy) না নিয়ে প্রতি zone-এ ১৫–৩০ সেকেন্ড পরপর **batch matching** করুন: অপেক্ষমাণ সব অর্ডার × available সব rider-এর একটা cost matrix (pickup ETA, খাবার তৈরির সময়ের সাথে পার্থক্য, rider কতক্ষণ বসে আছে, একই রেস্টুরেন্টের দুটো অর্ডার একসাথে নেওয়া) বানিয়ে assignment সমাধান করুন।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** কাছের রেস্টুরেন্ট খোঁজা ও মেনু; অর্ডার ও পেমেন্ট; রেস্টুরেন্ট accept/reject; rider assignment; লাইভ ট্র্যাকিং ও ETA। NFR: অর্ডার ও পেমেন্ট স্টেট strongly consistent; অর্ডার দেওয়ার p99 < ১ s; rider assignment সাধারণত ২ মিনিটের মধ্যে; লোকেশন eventual চলে।\n\n**Estimation (ধরা যাক):** দিনে ৫ লাখ অর্ডার; ইফতারের আগের ১ ঘণ্টায় ৩০% = ১.৫ লাখ → গড় ~৪২ অর্ডার/s, burst ধরে **~১০০ অর্ডার/s**। অনলাইন rider ৪০ হাজার, প্রতি ৫ সেকেন্ডে লোকেশন → **৮,০০০ write/s**। ব্রাউজিং: ২০ লাখ DAU × ৩০টা পেজ = দিনে ৬ কোটি → peak ~৫,০০০ read/s — বেশিরভাগ cache/CDN থেকে। অর্থাৎ write খুব বেশি নয়; কঠিনতা algorithm ও consistency-তে।\n\n**API:** `GET /restaurants?lat=&lng=&cuisine=` · `GET /restaurants/{id}/menu` · `POST /orders` (body: items, address, payment_method, `idempotency_key`) → `{order_id, status}` · `POST /restaurant/orders/{id}/accept` (`prep_minutes` সহ) · rider অ্যাপ: WebSocket-এ লোকেশন + `POST /offers/{id}/accept|decline` · কাস্টমার: `GET /orders/{id}` + WebSocket-এ লাইভ আপডেট।\n\n**Data model:** `restaurants(id, location, delivery_zone polygon, open_hours, avg_prep_min)` (PostgreSQL + PostGIS, সার্চের জন্য Elasticsearch-এ কপি) · `menu_items(...)` (প্রতিটি রেস্টুরেন্টের মেনু JSON হিসেবে cache/CDN-এ) · `orders(id, customer_id, restaurant_id, rider_id, state, amount, payment_status, created_at, ...)` · `riders(id, status, zone, vehicle)` · বর্তমান লোকেশন Redis GEO-তে (`zone:{id}:riders`) · `offers(order_id, rider_id, expires_at, result)`।\n\n**Order state machine:** placed → restaurant_accepted → rider_assigned → picked_up → delivered (বা cancelled)। প্রতিটি transition conditional update (`WHERE state = ?`), তাই duplicate ইভেন্ট বা দেরিতে আসা ইভেন্ট স্টেট উল্টাতে পারে না।\n\n**Architecture:** Customer/Rider/Restaurant অ্যাপ → API gateway ও WebSocket gateway → Order, Catalog, Payment, Dispatch, Location, ETA সার্ভিস। ইভেন্ট (order_placed, accepted, location) Kafka-তে। Dispatch সার্ভিস zone অনুযায়ী partition করা — ধানমন্ডি zone-এর ম্যাচিং একটা worker-এ।\n\n**Deep dive:** (১) **Dispatch timing:** `dispatch_at = food_ready_at − rider_travel_eta − buffer`। prep time ML মডেল দিয়ে অনুমান (রেস্টুরেন্ট, সময়, অর্ডারের আকার)। (২) **Batch matching:** প্রতি zone-এ ২০ সেকেন্ডে একবার; cost = pickup দেরি + খাবার ঠান্ডা হওয়ার শাস্তি + rider idle সময়ের ন্যায্যতা; ছোট সমস্যায় Hungarian algorithm, বড়টায় greedy + local search। (৩) **Stacking:** একই রেস্টুরেন্ট বা কাছাকাছি গন্তব্যের দুটো অর্ডার এক rider-এ — দক্ষতা বাড়ে কিন্তু দ্বিতীয় কাস্টমারের দেরি সীমার (যেমন +৮ মিনিট) মধ্যে রাখতে হবে। (৪) **Offer:** rider-কে অফার, ৩০ সেকেন্ড timeout; decline বা timeout হলে পরের batch-এ আবার। Double assignment ঠেকাতে `UPDATE riders SET status=\'assigned\' WHERE id=? AND status=\'available\'`। (৫) **ETA:** prep বাকি + rider-এর রেস্টুরেন্ট পর্যন্ত + রেস্টুরেন্টে handoff + কাস্টমার পর্যন্ত — রাস্তার ঐতিহাসিক গতি (সময় ও এলাকা অনুযায়ী) থেকে।\n\n**Trade-off:** Batch matching ভালো global ফল দেয় কিন্তু প্রতিটি অর্ডারে ১০–২০ সেকেন্ড বাড়তি অপেক্ষা; instant greedy দ্রুত কিন্তু সামগ্রিকভাবে বেশি rider-মিনিট খরচ। Stacking = কম খরচ, কিন্তু খাবারের মান ঝুঁকি। Prep-time অনুমান ভুল হলে হয় rider বসে থাকে, নয় খাবার ঠান্ডা হয়।\n\n**Failure handling:** (১) Rider-এর অ্যাপ অফলাইন (heartbeat ৬০ সেকেন্ড নেই) → অর্ডার reassign, কাস্টমারকে জানানো। (২) রেস্টুরেন্ট ৩ মিনিটে accept করেনি → স্বয়ংক্রিয় কল/রিমাইন্ডার, তারপর বাতিল ও refund। (৩) bKash callback হারিয়ে গেছে → অর্ডার `payment_pending`-এ, পেমেন্ট গেটওয়েতে স্ট্যাটাস poll/reconciliation; callback idempotent। (৪) Redis লোকেশন হারাল → rider ৫ সেকেন্ডেই আবার পাঠাবে; ম্যাচিং এক cycle পিছায়। (৫) বৃষ্টিতে demand > supply → **graceful degradation**: ডেলিভারি ফি বাড়ানো (rider আকর্ষণ), দূরের রেস্টুরেন্ট সাময়িক লুকানো, ETA বাড়িয়ে সত্যি দেখানো, নতুন অর্ডারে সীমা।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Customer অ্যাপ', kind: 'client' }, { label: 'Restaurant ট্যাবলেট', kind: 'client' }, { label: 'Rider অ্যাপ', kind: 'client' }],
            [{ label: 'API Gateway', kind: 'gateway' }, { label: 'WebSocket Gateway', sub: 'লোকেশন, অফার, লাইভ স্ট্যাটাস', kind: 'gateway' }],
            [
              { label: 'Catalog / Search', kind: 'service' },
              { label: 'Order Service', sub: 'state machine', kind: 'service' },
              { label: 'Payment Service', kind: 'service' },
              { label: 'Dispatch Service', sub: 'zone-ভিত্তিক batch', kind: 'worker' },
              { label: 'ETA / Prep-time ML', kind: 'service' },
            ],
            [{ label: 'Kafka', sub: 'order ও location ইভেন্ট', kind: 'queue' }, { label: 'Redis GEO', sub: 'rider লোকেশন', kind: 'cache' }],
            [{ label: 'PostgreSQL + PostGIS', sub: 'orders, restaurants', kind: 'db' }, { label: 'Elasticsearch', sub: 'রেস্টুরেন্ট সার্চ', kind: 'search' }],
          ],
          caption: 'আমাদের ডিজাইন — Dispatch আলাদা সার্ভিস, প্রতি zone-এ নিয়মিত batch; অর্ডার স্টেট একটাই consistent DB-তে',
        },

        { t: 'h', text: 'সমস্যা ২: হোটেল / এয়ারলাইন বুকিং' },
        {
          t: 'p',
          text: 'একটা ট্রাভেল প্ল্যাটফর্মে হোটেল রুম আর ফ্লাইটের সিট বুকিং ডিজাইন করুন। ইউজার শহর ও তারিখ দিয়ে খোঁজে, একটা রুম (বা সিট) বেছে নেয়, ১০ মিনিটের মধ্যে পেমেন্ট করে, তারপর কনফার্মেশন পায়। একই রুম-রাত বা একই সিট কখনো দুজনের কাছে বিক্রি হবে না (যদি না ইচ্ছাকৃত overbooking নীতি থাকে)। ঈদের ছুটির আগে কক্সবাজারের হোটেল আর ঢাকা–চট্টগ্রাম ফ্লাইটে চাপ সবচেয়ে বেশি।',
        },
        {
          t: 'list',
          items: [
            'হোটেলে কি নির্দিষ্ট রুম নম্বর বিক্রি হয়, নাকি “Deluxe রুমের একটা”?',
            'একাধিক রাতের বুকিং — ৩ রাতের মধ্যে ১ রাত খালি না থাকলে?',
            'পেমেন্টের আগে hold কতক্ষণ? Hold শেষ হওয়ার পর পেমেন্ট সফল হলে?',
            'Search কতটা তাজা হতে হবে? Search-এ “খালি” দেখিয়ে বুকিং-এ “নেই” বলা কি গ্রহণযোগ্য?',
            'এয়ারলাইনের inventory কি আমাদের, নাকি বাইরের system (GDS) থেকে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'হোটেলে সাধারণত নির্দিষ্ট রুম নয়, **রুম টাইপ × তারিখ** বিক্রি হয়। তাই inventory টেবিল: `(hotel, room_type, date) → total, reserved`। ৩ রাতের বুকিং = তিনটা row এক transaction-এ, প্রতিটিতে `reserved < total` শর্ত। ফ্লাইটে উল্টো — নির্দিষ্ট সিট, তাই প্রতি সিটের একটা row।' },
            { q: 'হিন্ট ২', a: 'Search আর booking-কে আলাদা করুন। Search-এর জন্য cache/denormalized index — কয়েক সেকেন্ড পুরনো হলেও চলে, কারণ চূড়ান্ত চেক booking-এ। Booking-এ একটা **hold** (TTL সহ) — পেমেন্টের সময় inventory আটকে রাখে, মেয়াদ শেষে ফেরত।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** খোঁজা (শহর, তারিখ, অতিথি), বিস্তারিত ও দাম, hold, পেমেন্ট, কনফার্ম, বাতিল/refund। NFR: zero double booking (overbooking শুধু নীতি অনুযায়ী); search p99 < ৫০০ ms; booking strongly consistent; peak-এ search অনেক বেশি (search:book ≈ ২০০:১)।\n\n**Estimation (ধরা যাক):** ১০ হাজার হোটেল × গড় ৫টা রুম টাইপ × ৩৬৫ দিন = **~১.৮ কোটি inventory row** — একটা PostgreSQL-এ সহজেই ধরে (row ~১০০ byte → ~২ GB)। Peak search ২,০০০/s, booking ~১০/s। ফ্লাইট: দিনে ৩০০ ফ্লাইট × ১৮০ সিট × ৩৬৫ দিনের অগ্রিম = ~২ কোটি seat row। Write কম — চ্যালেঞ্জ concurrency, scale নয়।\n\n**API:** `GET /search/hotels?city=&check_in=&check_out=&guests=` · `GET /hotels/{id}/availability?...` · `POST /holds` body `{room_type_id, check_in, check_out, idempotency_key}` → `{hold_id, expires_at, price}` · `POST /bookings` body `{hold_id, payment_ref}` · `DELETE /bookings/{id}` (বাতিল)। ফ্লাইট: `GET /flights/{id}/seatmap`, `POST /holds {flight_instance_id, seats[]}`।\n\n**Data model:** `room_inventory(hotel_id, room_type_id, date, total, reserved, PRIMARY KEY(hotel_id, room_type_id, date))` · `holds(id, user_id, room_type_id, check_in, check_out, status, expires_at, idempotency_key UNIQUE)` · `bookings(id, hold_id, user_id, amount, status, payment_ref)`। ফ্লাইট: `seats(flight_instance_id, seat_no, class, status, hold_id, hold_expires_at)`।\n\n**Hold flow (হোটেল, এক transaction):** `UPDATE room_inventory SET reserved = reserved + 1 WHERE hotel_id=? AND room_type_id=? AND date >= :in AND date < :out AND reserved < total` → affected rows = রাতের সংখ্যা হলে hold insert ও commit, না হলে rollback (“এই তারিখে নেই”)। ফ্লাইট: `UPDATE seats SET status=\'held\', hold_id=?, hold_expires_at=now()+10min WHERE flight_instance_id=? AND seat_no=? AND status=\'available\'`।\n\n**Architecture:** Search Service (Elasticsearch + availability cache, inventory পরিবর্তনের ইভেন্ট থেকে আপডেট) · Inventory/Booking Service (PostgreSQL, hotel_id দিয়ে shard করা যায়) · Payment Service · Hold Expiry Worker · Notification। ফ্লাইটের জন্য Airline Adapter (GDS / এয়ারলাইনের API) circuit breaker সহ।\n\n**Deep dive:** (১) **Hold expiry:** worker প্রতি মিনিটে `expires_at < now() AND status=\'active\'` hold খুঁজে inventory ফেরত দেয় — শর্তসহ আপডেট, যাতে একই সময়ে পেমেন্ট confirm-এর সাথে race না হয়। (২) **পেমেন্ট দেরিতে সফল:** hold শেষ হওয়ার পর পেমেন্ট এলে আবার hold নেওয়ার চেষ্টা; না পেলে স্বয়ংক্রিয় refund — ইউজারকে স্পষ্ট বার্তা। (৩) **Search cache:** প্রতি (hotel, date) “আনুমানিক খালি” সংখ্যা Redis-এ; ১–৫ সেকেন্ড পুরনো হতে পারে। (৪) **Overbooking:** হোটেল/এয়ারলাইন ঐতিহাসিক no-show দেখে ইচ্ছা করে ৩–৫% বেশি বিক্রি করে — তখন শর্ত `reserved < total × 1.05`; ব্যবসায়িক নীতি, ইঞ্জিনিয়ারিং নয়। (৫) **Hotspot:** ঈদের আগে একটা জনপ্রিয় হোটেলের একই row-তে অনেক concurrent UPDATE — row lock-এ লাইন পড়ে, কিন্তু প্রতিটি transaction কয়েক ms, তাই ১০/s-এ সমস্যা নেই; বড় হলে waiting room।\n\n**Trade-off:** Pessimistic (`SELECT FOR UPDATE`) বনাম conditional/optimistic update — এখানে conditional update সহজ ও দ্রুত। Search-এ eventual consistency মানে মাঝে মাঝে “দুঃখিত, আর নেই” — বিনিময়ে search দ্রুত ও সস্তা। Hold লম্বা হলে ইউজারের সুবিধা, কিন্তু অন্যরা inventory দেখতে পায় না (scalper ঝুঁকি)।\n\n**Failure handling:** (১) ডাবল ক্লিক/নেটওয়ার্ক retry → `idempotency_key` UNIQUE, আগের hold ফেরত। (২) Payment গেটওয়ে timeout → booking `payment_pending`, পরে reconciliation; কখনো অনুমানে confirm নয়। (৩) DB primary failover → চলমান transaction rollback, client idempotent retry। (৪) GDS ধীর/বন্ধ → circuit breaker, cached ভাড়া “আনুমানিক” লেবেলে, বুকিং সাময়িক বন্ধ। (৫) Expiry worker বন্ধ → hold জমে inventory আটকে যায় — worker-এর lag-এ alert, আর booking-এর সময়ও `expires_at` চেক (lazy expiry)।',
            },
          ],
        },
        {
          t: 'code',
          lang: 'sql',
          code: "-- 3-night hold for one Deluxe room: all nights or nothing\nBEGIN;\nUPDATE room_inventory\n   SET reserved = reserved + 1\n WHERE hotel_id = :h AND room_type_id = :rt\n   AND date >= :check_in AND date < :check_out\n   AND reserved < total;\n-- application: if affected_rows <> nights then ROLLBACK (sold out on some night)\nINSERT INTO holds (id, user_id, room_type_id, check_in, check_out, status, expires_at, idempotency_key)\nVALUES (:id, :u, :rt, :check_in, :check_out, 'active', now() + interval '10 minutes', :key);\nCOMMIT;",
        },

        { t: 'h', text: 'সমস্যা ৩: Codeforces / LeetCode-এর মতো Online Code Judge' },
        {
          t: 'p',
          text: 'একটা online judge ডিজাইন করুন: ইউজার কোনো সমস্যার সমাধান (C++, Java, Python ইত্যাদি) জমা দেয়, সিস্টেম লুকানো test case-এ চালিয়ে time ও memory limit মেনে রায় দেয় — Accepted, Wrong Answer, Time Limit Exceeded, Memory Limit Exceeded, Runtime Error, Compilation Error। কনটেস্টের সময় লাইভ standings দেখাতে হবে। ধরা যাক একটা জাতীয় প্রোগ্রামিং কনটেস্টের অনলাইন প্রিলিমিনারিতে ৩০ হাজার প্রতিযোগী।',
        },
        {
          t: 'list',
          items: [
            'কনটেস্টে কত প্রতিযোগী, কত সময়, প্রতি জনে গড়ে কতটা submission?',
            'একটা submission চালাতে কত CPU-সেকেন্ড লাগে (test সংখ্যা × time limit)?',
            'ইউজারের কোড যদি `rm -rf /`, fork bomb বা network-এ কিছু পাঠাতে চায়?',
            'একই কোড দুবার চালালে দুই রকম সময় এলে কি ন্যায্য হবে?',
            'রায় কত দ্রুত দেখাতে হবে? শেষ ১০ মিনিটের ভিড়ে queue লম্বা হলে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'Submit আর judge-কে আলাদা করুন: submission সার্ভিস কোড সেভ করে একটা **queue**-তে কাজ দেয় এবং সাথে সাথে `queued` ফেরত দেয়। Judge worker-রা queue থেকে নিয়ে চালায়। এতে peak-এ ওয়েবসাইট ধীর হয় না — শুধু queue লম্বা হয়, আর worker বাড়িয়ে সেটা কমানো যায়।' },
            { q: 'হিন্ট ২', a: 'ইউজারের কোড = শত্রুর কোড। প্রতিটি run একটা **sandbox**-এ: আলাদা namespace (নিজস্ব filesystem, process, network ছাড়া), cgroup দিয়ে memory/CPU/process সংখ্যার সীমা, seccomp দিয়ে বিপজ্জনক system call বন্ধ, read-only filesystem, output-এর আকারে সীমা। আর সময় মাপুন **CPU time**-এ, wall time-এ নয়।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** সমস্যা দেখা; একাধিক ভাষায় submit; নিরাপদে compile ও run; রায় + সময় + মেমরি; কনটেস্ট, penalty ও লাইভ standings; rejudge। NFR: ন্যায্যতা (একই কোড একই রায়), নিরাপত্তা, কনটেস্টে রায় সাধারণত < ৩০ সেকেন্ড।\n\n**Estimation (ধরা যাক):** ৩০ হাজার প্রতিযোগী × গড় ৮ submission = ২.৪ লাখ submission ২ ঘণ্টায় → গড় ~৩৩/s, শেষ দিকের ভিড়ে **~১০০/s**। প্রতি submission গড়ে ৪০টা test × ~০.১৫ s ≈ **~৬ CPU-s** (TLE হলে অনেক বেশি)। Peak-এ ১০০ × ৬ = **~৬০০ core** একসাথে ব্যস্ত; headroom ধরে ~৮০০–১,০০০ core। কনটেস্টের আগে pre-warm। Test data: ৫,০০০ সমস্যা × গড় ২০ MB = ১০০ GB — object storage-এ, judge নোডে local SSD cache।\n\n**API:** `POST /submissions` `{problem_id, contest_id?, language, source}` → `{submission_id, status: "queued"}` · `GET /submissions/{id}` (বা WebSocket/SSE-তে রায় push) · `GET /contests/{id}/standings?page=` · `POST /admin/problems/{id}/rejudge`।\n\n**Data model:** `problems(id, time_limit_ms, memory_limit_mb, checker_type, testset_version)` · `testcases` → object storage-এ `problems/{id}/v{n}/01.in, 01.out` + checksum · `submissions(id, user_id, problem_id, contest_id, language, source_ref, status, verdict, max_time_ms, max_mem_kb, failed_test, created_at)` · standings Redis sorted set-এ + DB-তে টেকসই।\n\n**Architecture:** Web/API → Submission Service (কোড object storage/DB-তে) → priority queue (contest > practice) → Judge workers (প্রতিটি নোডে কয়েকটা sandbox slot) → Result Service (DB আপডেট, standings, push)।\n\n**Deep dive:** (১) **Sandbox:** isolate/nsjail-এর মতো টুল বা container — PID/mount/network namespace, cgroup (`memory.max`, `pids.max` = fork bomb বন্ধ), seccomp allowlist, read-only rootfs + ছোট tmpfs, output সীমা (যেমন ৬৪ MB), wall-clock সীমা = CPU সীমার ২–৩ গুণ (sleep করে আটকে থাকা ঠেকাতে)। আরো শক্ত বিচ্ছিন্নতা চাইলে microVM (Firecracker-এর মতো)। (২) **ন্যায্যতা:** একই instance type, প্রতিটি sandbox একটা নির্দিষ্ট CPU core-এ pin, একই নোডে অতিরিক্ত কাজ নয়; সীমার কাছাকাছি TLE হলে স্বয়ংক্রিয়ভাবে আরেকবার চালানো। (৩) **Checker:** সাধারণ diff, floating point tolerance, একাধিক সঠিক উত্তরের জন্য special checker প্রোগ্রাম (সেটাও sandbox-এ)। (৪) **প্রথম ব্যর্থ test-এ থামা** (ICPC ধরন, CPU বাঁচে) বনাম সব test চালিয়ে আংশিক নম্বর (IOI ধরন)। (৫) **Standings:** score = (solved desc, penalty asc); প্রতি রায়ে Redis ZSET আপডেট; শেষ ঘণ্টায় **freeze** — নিজের রায় দেখা যায়, standings নয়।\n\n**Trade-off:** Container দ্রুত চালু হয় কিন্তু kernel শেয়ার করে; microVM বেশি নিরাপদ কিন্তু চালুর খরচ বেশি — তাই warm pool। Contest-কে অগ্রাধিকার দিলে practice ইউজার দেরিতে রায় পায়। Poll সহজ, push (SSE) কম লোড।\n\n**Failure handling:** (১) Judge worker মাঝপথে মারা গেল → queue-র visibility timeout শেষে কাজ অন্য worker পায়; রায় লেখা conditional (`WHERE status=\'judging\' AND attempt=?`) তাই দুবার লেখা হয় না। (২) ভুল test data ধরা পড়ল → testset version বাড়িয়ে প্রভাবিত submission rejudge। (৩) Queue জমে গেলে → ইউজারকে “queue-তে আপনার অবস্থান” দেখানো, worker autoscale, practice submission সাময়িক বন্ধ। (৪) Infinite output বা বিশাল ফাইল → output সীমায় কেটে Output Limit Exceeded। (৫) একটা judge নোডের হার্ডওয়্যার সমস্যায় অস্বাভাবিক TLE → নোড-স্তরের verdict পরিসংখ্যান মনিটর, সন্দেহজনক নোড বাদ দিয়ে rejudge।',
            },
          ],
        },
        {
          t: 'calc',
          title: 'কনটেস্টের peak-এ কত CPU core লাগবে',
          rows: [
            { label: 'মোট submission', expr: '৩০,০০০ × ৮', value: '২,৪০,০০০' },
            { label: 'গড় হার', expr: '২,৪০,০০০ ÷ ৭,২০০ s', value: '~৩৩/s' },
            { label: 'শেষ দিকের peak (৩ গুণ)', expr: '৩৩ × ৩', value: '~১০০/s' },
            { label: 'প্রতি submission CPU', expr: '৪০ test × ০.১৫ s', value: '~৬ CPU-s' },
            { label: 'একসাথে ব্যস্ত core', expr: '১০০/s × ৬ s', value: '~৬০০ core' },
            { label: 'Headroom সহ', expr: '৬০০ × ১.৫', value: '~৯০০ core' },
          ],
          note: 'Little’s law: একসাথে চলমান কাজ = আগমনের হার × প্রতিটি কাজের সময়। TLE submission বেশি হলে সংখ্যা দ্রুত বাড়ে — তাই প্রথম ব্যর্থ test-এ থামা গুরুত্বপূর্ণ।',
        },

        { t: 'h', text: 'সমস্যা ৪: BPL লাইভ স্ট্রিমের Live Comments' },
        {
          t: 'p',
          text: 'একটা OTT প্ল্যাটফর্মে BPL ফাইনাল লাইভ দেখাচ্ছে। দর্শকরা ভিডিওর পাশে কমেন্ট ও রিঅ্যাকশন (৬-এ আগুন, উইকেটে কান্না) দেয়, আর সবাই কয়েক সেকেন্ডের মধ্যে নতুন কমেন্ট দেখে। ধরা যাক ফাইনালে একসাথে ২০ লাখ দর্শক, আর একটা ছক্কার পর কয়েক সেকেন্ডে হাজার হাজার কমেন্ট।',
        },
        {
          t: 'list',
          items: [
            'সেকেন্ডে কত কমেন্ট, peak কত? প্রতিটি দর্শককে কি **সব** কমেন্ট দেখাতে হবে?',
            'একজন মানুষ সেকেন্ডে কতগুলো কমেন্ট পড়তে পারে?',
            'ভিডিও স্ট্রিম ২০ সেকেন্ড পিছিয়ে চলে, কিন্তু কমেন্ট তাৎক্ষণিক — উইকেটের আগেই “আউট!!” দেখা গেলে?',
            'গালি/আপত্তিকর কমেন্ট (বাংলা ও Banglish) কীভাবে আটকাবেন?',
            'কমেন্ট কি পরে replay-তে দেখাতে হবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'হিসাব করুন: ৫,০০০ কমেন্ট/s × ২০ লাখ দর্শক = সেকেন্ডে ১,০০০ কোটি ডেলিভারি — অসম্ভব, আর অর্থহীনও, কারণ মানুষ সেকেন্ডে ৫–১০টার বেশি পড়তে পারে না। তাই প্রতিটি স্ট্রিমের কমেন্ট থেকে প্রতি সেকেন্ডে একটা ছোট **নমুনা batch** বানিয়ে সেটাই সবাইকে পাঠান।' },
            { q: 'হিন্ট ২', a: 'Fan-out-কে একটা **গাছ** হিসেবে ভাবুন: sampler প্রতি সেকেন্ডে একটা batch পাঠায় → কয়েক ডজন WebSocket gateway নোড (প্রতিটি স্ট্রিমে একবার subscribe) → প্রতিটি gateway নিজের ৫০ হাজার connection-এ। Gateway-রা প্রতিটি ইউজারের জন্য আলাদা subscribe করে না।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** কমেন্ট পোস্ট; সবার কাছে ~২–৩ সেকেন্ডে নতুন কমেন্ট (নমুনা); রিঅ্যাকশন কাউন্ট; moderation; per-user rate limit; replay-র জন্য সংরক্ষণ। NFR: availability ও তাজা ডেটা completeness-এর চেয়ে বেশি জরুরি; একটা কমেন্ট হারানো বড় সমস্যা নয়।\n\n**Estimation (ধরা যাক):** ২০ লাখ একসাথে দর্শক; peak ৫,০০০ কমেন্ট/s, রিঅ্যাকশন ৫০,০০০/s। প্রতি দর্শককে প্রতি সেকেন্ডে একটা frame (≤১০টা কমেন্ট + রিঅ্যাকশন কাউন্ট, ~২ KB) → **২০ লাখ frame/s, ~৪ GB/s egress**। প্রতি gateway নোডে ৫০ হাজার connection → **~৪০টা নোড** (headroom সহ ৬০)। Ingest মাত্র ৫৫ হাজার/s — সহজ; চ্যালেঞ্জ egress।\n\n**API:** `POST /streams/{id}/comments` `{text, client_msg_id}` → `202` · `POST /streams/{id}/reactions` `{type}` · `WS /streams/{id}/live` → frame `{ts, comments:[...], reactions:{fire: 12034, ...}}` · `GET /streams/{id}/comments?from_ts=&to_ts=` (replay)।\n\n**Data model:** `comments(stream_id, bucket_minute, comment_id (Snowflake), user_id, text, status)` — Cassandra-তে partition key `(stream_id, bucket_minute)` যাতে একটা partition অতিরিক্ত বড় না হয়। রিঅ্যাকশন শুধু aggregated counter (প্রতি সেকেন্ডে), আলাদা row নয়।\n\n**Architecture:** Client → Comment Ingest (rate limit, দ্রুত blocklist filter) → Kafka (`comments`, key = stream_id) → (ক) storage writer → Cassandra; (খ) **Sampler/Aggregator** (প্রতি স্ট্রিমে একটা owner) প্রতি সেকেন্ডে batch বানায় → pub/sub (Redis pub/sub বা internal broker, topic = stream_id) → WebSocket gateway-রা → দর্শক।\n\n**Deep dive:** (১) **নমুনা নির্বাচন:** প্রতি সেকেন্ডে সর্বোচ্চ ১০টা — verified/জনপ্রিয় ইউজার, বন্ধুর কমেন্ট (এটা gateway-তে প্রতি ইউজারে যোগ), দৈর্ঘ্য ও ভাষার বৈচিত্র্য, বাকিগুলো র‍্যান্ডম। নিজের কমেন্ট সবসময় নিজের স্ক্রিনে (client-side তাৎক্ষণিক দেখানো)। (২) **ভিডিওর সাথে মেলানো:** HLS স্ট্রিম ~১৫–৩০ সেকেন্ড পিছিয়ে; প্রতিটি কমেন্টে server timestamp, client নিজের player-এর বর্তমান সময় দেখে কমেন্ট buffer থেকে দেখায় — উইকেটের spoiler আটকায়। (৩) **রিঅ্যাকশন:** প্রতিটি ingest নোড local-ভাবে গুনে প্রতি সেকেন্ডে aggregator-এ পাঠায় — ৫০ হাজার/s থেকে কয়েক ডজন মেসেজ/s। (৪) **Moderation:** sync পথে দ্রুত blocklist (বাংলা, Banglish বানানভেদ সহ); async ML মডেল পরে সরিয়ে দিতে পারে; নতুন account-এ slow mode; shadow ban। (৫) **Connection storm:** ম্যাচ শুরু বা অ্যাপ আপডেটের পর একসাথে লাখো reconnect — client-এ jitter সহ exponential backoff, gateway-তে নতুন connection-এর হার সীমা।\n\n**Trade-off:** সম্পূর্ণতা বনাম পাঠযোগ্যতা ও খরচ — সব কমেন্ট দেখানো অসম্ভব, নমুনা সচেতন সিদ্ধান্ত। ভিডিওর সাথে মেলালে কমেন্ট দেরিতে দেখা যায় (কিন্তু spoiler নেই)। WebSocket দ্বিমুখী ও দ্রুত, কিন্তু stateful — scale ও deploy কঠিন; SSE সহজ (শুধু server→client), পোস্ট HTTP দিয়ে।\n\n**Failure handling:** (১) Gateway নোড মারা গেল → তার ৫০ হাজার client jitter সহ অন্য নোডে reconnect, শেষ দেখা timestamp পাঠিয়ে মাঝের কয়েক সেকেন্ড (বা শুধু সর্বশেষ batch) পায়। (২) Kafka lag → live পথে পুরনো কমেন্ট বাদ (১০ সেকেন্ডের বেশি পুরনো দেখানো অর্থহীন), storage পথ পরে ধরবে। (৩) Sampler-এর owner মারা গেল → lease শেষে আরেক নোড owner, ১–২ সেকেন্ড ফাঁক। (৪) Moderation ML ধীর → sync blocklist চলতে থাকে, ML পরে সরায় (live-এ fail-open, কিন্তু রিপোর্ট হওয়া কমেন্ট দ্রুত লুকানো)। (৫) Cassandra সমস্যা → live comment চলবে (Kafka-তে জমা), replay দেরিতে।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'দর্শক (২০ লাখ)', sub: 'মোবাইল, স্মার্ট টিভি, ওয়েব', kind: 'client' }],
            [{ label: 'L4 LB', kind: 'lb' }, { label: 'WebSocket gateway × ৪০–৬০', sub: 'প্রতিটিতে ~৫০k connection', kind: 'gateway' }],
            [{ label: 'Comment Ingest', sub: 'rate limit, blocklist', kind: 'service' }, { label: 'Pub/Sub', sub: 'topic = stream_id', kind: 'queue' }],
            [{ label: 'Kafka', sub: 'comments, reactions', kind: 'queue' }, { label: 'Sampler / Aggregator', sub: 'প্রতি সেকেন্ডে ১টা batch', kind: 'worker' }, { label: 'ML Moderation', sub: 'async', kind: 'worker' }],
            [{ label: 'Cassandra', sub: 'replay-র জন্য সব কমেন্ট', kind: 'db' }],
          ],
          caption: 'Fan-out গাছ: ৫,০০০ কমেন্ট/s → sampler-এ ১ batch/s → ৬০ gateway → ২০ লাখ স্ক্রিন',
        },

        { t: 'h', text: 'Example-data: ছক্কার পরের ১০ সেকেন্ড' },
        {
          t: 'scenario',
          title: 'BPL ফাইনাল, শেষ ওভারে ছক্কা — fan-out-এর আসল সংখ্যা',
          intro: 'ধরা যাক ২০ লাখ দর্শক, ৫০টা gateway নোড (প্রতিটিতে ৪০ হাজার connection)। ছক্কার পর ১০ সেকেন্ডে কমেন্ট ৫০০/s থেকে লাফিয়ে ৮,০০০/s, রিঅ্যাকশন ৮০,০০০/s।',
          data: {
            head: ['ডিজাইন', 'প্রতি সেকেন্ডে ডেলিভারি', 'Egress', 'ফলাফল'],
            rows: [
              ['Naive: প্রতিটি কমেন্ট প্রতিটি দর্শককে', '৮,০০০ × ২০ লাখ = ১,৬০০ কোটি', '~৩ TB/s', 'অসম্ভব — gateway ও network ধসে'],
              ['প্রতিটি রিঅ্যাকশনও আলাদা ইভেন্ট', '+ ৮০,০০০ × ২০ লাখ', 'আরো বহুগুণ', 'অসম্ভব'],
              ['নমুনা (১০টা/s) + রিঅ্যাকশন কাউন্ট, ১ frame/s', '২০ লাখ frame', '~৪ GB/s', 'সম্ভব — ৫০ নোডে ~৮০ MB/s করে'],
              ['Pub/sub থেকে gateway-তে', '১ batch × ৫০ নোড', 'নগণ্য', 'Fan-out-এর ভার gateway-র local loop-এ'],
            ],
            caption: 'আমাদের ধরে নেওয়া সংখ্যা; প্রতি কমেন্ট ~২০০ byte, প্রতি frame ~২ KB',
          },
          steps: [
            'Ingest ৮,০০০ কমেন্ট/s সহজেই নেয় — Kafka-তে এটা ছোট সংখ্যা।',
            'Sampler প্রতি সেকেন্ডে ৮,০০০ থেকে ১০টা বেছে নেয়, আর রিঅ্যাকশন যোগ করে একটা সংখ্যা বানায় (“আগুন: ৮০,০০০”)।',
            'একটা batch pub/sub-এ যায়, ৫০টা gateway পায় — মোট ৫০টা মেসেজ।',
            'প্রতিটি gateway নিজের ৪০ হাজার connection-এ একই frame লেখে — serialize একবার, লেখা ৪০ হাজার বার।',
            'Client player-এর সময়ের সাথে মিলিয়ে ২০ সেকেন্ড পরে ছক্কার ভিডিওর সাথেই কমেন্ট দেখায়।',
          ],
          result: 'মূল অন্তর্দৃষ্টি: fan-out-এর আকার কমানো যায় না, কিন্তু **কী** ছড়াবেন তা নিয়ন্ত্রণ করা যায়। মানুষের পড়ার ক্ষমতা আসল সীমা — সেটাকে ডিজাইনের সীমা বানালে সমস্যা ১,০০০ গুণ ছোট হয়।',
        },

        {
          t: 'when',
          title: 'কখন TTL-সহ “hold / reservation” প্যাটার্ন ব্যবহার করবেন',
          use: [
            { s: 'সীমিত inventory আর পেমেন্টে কয়েক মিনিট লাগে (হোটেল, ফ্লাইট, বাস টিকিট, সিনেমার সিট)', why: 'পেমেন্টের সময় অন্য কেউ যেন একই জিনিস না নেয়, আবার পেমেন্ট না হলে inventory চিরকাল আটকে না থাকে।' },
            { s: 'বাইরের system-এর সাথে দুই ধাপের কাজ (এয়ারলাইনে PNR hold, তারপর ticketing)', why: 'Hold-কে saga-র প্রথম ধাপ ধরা যায় — ব্যর্থ হলে release-ই compensation।' },
            { s: 'Flash sale-এ cart-এ যোগ মানেই স্টক কমানো', why: 'ছোট TTL (৫–১০ মিনিট) দিয়ে oversell ছাড়াই ইউজারকে নিশ্চয়তা দেওয়া যায়।' },
            { s: 'Food delivery-তে rider-কে অফার দেওয়া', why: 'অফার একটা ছোট hold (৩০ সেকেন্ড) — সেই সময়ে অন্য অর্ডার ওই rider-কে পায় না।' },
          ],
          avoid: [
            { s: 'Inventory কার্যত অসীম (ডিজিটাল পণ্য, সাবস্ক্রিপশন)', why: 'আটকে রাখার কিছু নেই — hold শুধু জটিলতা ও expiry worker যোগ করে।' },
            { s: 'পেমেন্ট সাথে সাথে হয় (wallet balance থেকে এক ধাপে)', why: 'এক transaction-এই স্টক কমানো ও টাকা কাটা যায়; আলাদা hold দরকার নেই।' },
            { s: 'Hold দীর্ঘ (ঘণ্টা বা দিন) আর চাহিদা বেশি', why: 'Scalper বা bot hold করে inventory আটকে রাখবে; তখন আগে পেমেন্ট বা ছোট hold + সীমা লাগবে।' },
            { s: 'Expiry নির্ভরযোগ্যভাবে চালানোর ব্যবস্থা নেই', why: 'Expiry worker থেমে গেলে inventory “ভূতুড়ে” hold-এ আটকে যায় — lazy expiry চেক ছাড়া এই প্যাটার্ন বিপজ্জনক।' },
          ],
        },
        {
          t: 'decide',
          title: 'Booking inventory-র জন্য কোন store?',
          situation: 'একটা ট্রাভেল স্টার্টআপ ৫ হাজার হোটেলের inventory রাখবে — প্রায় ৯০ লাখ (hotel, room_type, date) row। Peak-এ booking ১৫/s, search ১,৫০০/s। শর্ত: কখনো double booking নয়, ৩ রাতের বুকিং হয় পুরোটা নয়তো কিছুই না। কী বেছে নেবেন?',
          options: [
            { label: 'Cassandra — scale বেশি, LWW দিয়ে reserved কাউন্ট আপডেট', ok: false, why: 'দুটো concurrent বুকিং একই row-তে read-modify-write করলে LWW একটাকে নীরবে মুছে দেবে — double booking। Multi-row atomicity-ও নেই।' },
            { label: 'PostgreSQL — conditional UPDATE এক transaction-এ, search-এর জন্য আলাদা Elasticsearch/Redis cache', ok: true, why: '৯০ লাখ row ও ১৫ TPS একটা PostgreSQL-এর জন্য খুব ছোট। ACID transaction তিন রাতকে atomic রাখে, `reserved < total` শর্ত oversell ঠেকায়; search-এর চাপ cache নেয়।' },
            { label: 'শুধু Redis — DECR দিয়ে প্রতি রাতের কাউন্ট', ok: false, why: 'তিনটা আলাদা key-র DECR একসাথে atomic নয় (Lua দিয়ে করা যায়, কিন্তু durability ও audit দুর্বল); বুকিং ব্যবসার মূল রেকর্ড।' },
            { label: 'MongoDB, প্রতিটি হোটেল একটা বিশাল document-এ সব তারিখ', ok: false, why: 'Document অনেক বড় হয়ে যায়, একটা জনপ্রিয় হোটেলের সব বুকিং একই document-এ lock প্রতিযোগিতা — আর সুবিধাও নেই।' },
          ],
        },
        {
          t: 'decide',
          title: 'ইফতারের peak-এ rider assignment',
          situation: 'ঢাকার গুলশান zone-এ ইফতারের আগে ২০ মিনিটে ৬০০ অর্ডার, অনলাইন rider ২৫০ জন। গড় prep time ১৮ মিনিট। এখন প্রতিটি অর্ডার আসামাত্র সবচেয়ে কাছের available rider-কে পাঠানো হয়, আর অভিযোগ: rider-রা রেস্টুরেন্টে বসে থাকে, অথচ অনেক অর্ডার rider পায় না। কী করবেন?',
          options: [
            { label: 'আরো rider নিয়োগ করব — এটা শুধু supply সমস্যা', ok: false, why: 'Supply কম ঠিকই, কিন্তু যারা আছে তারা ১৫ মিনিট বসে থাকছে — আগে দক্ষতা ঠিক না করলে নতুন rider-ও বসে থাকবে।' },
            { label: 'Prep-time অনুমান দিয়ে dispatch দেরিতে করা, আর ২০ সেকেন্ডের batch matching-এ একই রেস্টুরেন্টের অর্ডার stack করা', ok: true, why: 'Rider খাবার তৈরির সময় পৌঁছালে বসে থাকার সময় বাঁচে; batch-এ global ভালো assignment আর stacking-এ এক trip-এ দুটো ডেলিভারি — একই ২৫০ জনে অনেক বেশি অর্ডার।' },
            { label: 'প্রতিটি অর্ডার একসাথে ১০ জন rider-কে broadcast, যে আগে নেয়', ok: false, why: 'সবচেয়ে কাছের বা উপযুক্ত rider পাওয়া যায় না, race ও হতাশা বাড়ে, আর global optimum থেকে আরো দূরে।' },
            { label: 'অর্ডার গ্রহণই বন্ধ করে দেব', ok: false, why: 'শেষ উপায় হিসেবে সীমা দেওয়া যায়, কিন্তু মূল অদক্ষতা ঠিক না করে ব্যবসা হারানো।' },
          ],
        },
        {
          t: 'decide',
          title: 'Code judge-এর sandbox',
          situation: 'একটা বিশ্ববিদ্যালয়ের প্রোগ্রামিং ক্লাব নিজস্ব online judge বানাচ্ছে। প্রথম সংস্করণে judge worker সাধারণ Linux process হিসেবে ইউজারের binary চালায়, শুধু `ulimit` দিয়ে সময় ও মেমরি সীমা। একজন সদস্য বলল এটা যথেষ্ট। আপনার পরামর্শ?',
          options: [
            { label: 'যথেষ্ট — ulimit-ই সময় ও মেমরি সামলায়', ok: false, why: 'ulimit network, filesystem পড়া (অন্যের test output!), fork bomb-এর সব দিক বা system call আটকায় না। একটা submission পুরো judge বা test data ফাঁস করতে পারে।' },
            { label: 'isolate/nsjail-এর মতো sandbox — namespace, cgroup, seccomp, network নেই, read-only filesystem', ok: true, why: 'প্রোগ্রামিং কনটেস্টের জন্য তৈরি টুল; প্রতিটি run বিচ্ছিন্ন, সীমা kernel স্তরে প্রয়োগ, আর CPU time নির্ভুলভাবে মাপা যায়।' },
            { label: 'প্রতিটি submission-এর জন্য নতুন cloud VM', ok: false, why: 'নিরাপদ কিন্তু VM চালু হতে ৩০–৬০ সেকেন্ড আর খরচ অনেক — কনটেস্টে অগ্রহণযোগ্য।' },
            { label: 'কোড আগে regex দিয়ে স্ক্যান করে বিপজ্জনক শব্দ (system, fork) থাকলে বাতিল', ok: false, why: 'সহজেই এড়ানো যায় (macro, inline assembly, অন্য API); আর বৈধ কোডও বাতিল হবে। নিরাপত্তা runtime বিচ্ছিন্নতায়, স্ক্যানে নয়।' },
          ],
        },
      ],
      deep: [
        { t: 'h', text: 'ইন্টারভিউয়ারের follow-up প্রশ্ন ও মডেল উত্তর' },
        { t: 'h3', text: 'Food Delivery — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Dispatch সার্ভিস zone-ভিত্তিক — কিন্তু zone-এর সীমানার কাছের অর্ডার আর rider?', a: 'Zone-গুলো একটু overlap করে বানানো যায়, বা matching-এর সময় পাশের zone-এর সীমানার কাছের idle rider-দেরও candidate হিসেবে নেওয়া যায়। Conflict এড়াতে rider assign হয় conditional update দিয়ে — দুটো zone একই rider-কে বেছে নিলে একটা সফল হয়, অন্যটা পরের cycle-এ আরেকজন নেয়। Hexagon (H3) সেল দিয়ে zone বানালে প্রতিবেশী খোঁজা সহজ।' },
            { q: 'Prep time কীভাবে অনুমান করবেন, আর ভুল হলে?', a: 'ঐতিহাসিক ডেটা থেকে মডেল: রেস্টুরেন্ট, দিনের সময়, আইটেমের সংখ্যা ও ধরন, বর্তমানে রেস্টুরেন্টে কতগুলো অর্ডার চলছে। রেস্টুরেন্ট accept করার সময় নিজেও prep minute দিতে পারে — দুটো মিলিয়ে। Rider পৌঁছানোর সময় ও “খাবার হ্যান্ডওভার” সময় রেকর্ড করে মডেলকে ক্রমাগত শেখানো। ভুলের প্রভাব কমাতে buffer রাখা আর রেস্টুরেন্টকে “খাবার তৈরি” বাটন দেওয়া।' },
            { q: 'কাস্টমার একটা অর্ডার দিয়েছে, কিন্তু অ্যাপ timeout দেখাল এবং সে আবার চাপল। দুটো অর্ডার হলো — কীভাবে ঠেকাবেন?', a: 'Client প্রতিটি checkout-এর জন্য একটা idempotency key বানায় (চেকআউট স্ক্রিনে একবার), retry-তে একই key পাঠায়। Order Service-এ key-তে UNIQUE constraint — দ্বিতীয় রিকোয়েস্ট আগের অর্ডারের ফলাফল ফেরত দেয়। পেমেন্ট গেটওয়ের সাথেও একই order_id ব্যবহার, যাতে দুবার কাটা না হয়।' },
            { q: 'লাইভ ট্র্যাকিং-এ কাস্টমার প্রতি ৫ সেকেন্ডে rider-এর লোকেশন পায় — ১ লাখ সক্রিয় ডেলিভারিতে এটা কত লোড, আর কীভাবে কমাবেন?', a: '১ লাখ ÷ ৫ = ২০ হাজার push/s — সামলানো যায়। কমাতে: শুধু যখন কাস্টমার স্ক্রিন খোলা রাখে তখন subscribe; rider রেস্টুরেন্টে থাকলে আপডেট বন্ধ; client-এ interpolation দিয়ে মসৃণ নড়াচড়া, তাই ১০ সেকেন্ডে একবার হলেও চলে। Location Service থেকে শুধু ওই অর্ডারের subscriber-দের কাছে পাঠানো (order_id দিয়ে pub/sub topic)।' },
          ],
        },
        { t: 'h3', text: 'Hotel / Airline Booking — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'ঈদের সকালে একটা জনপ্রিয় হোটেলের শেষ ৫টা রুমের জন্য সেকেন্ডে ২,০০০ জন চেষ্টা করছে — কী হবে?', a: 'সব transaction একই কয়েকটা row-তে lock নিতে চাইবে — DB-তে লাইন, connection pool শেষ, অন্য হোটেলের বুকিংও ধীর। সমাধান: (১) Redis-এ ওই room_type-date-এর জন্য একটা দ্রুত gate (atomic DECR) — শেষ হলে সাথে সাথে “sold out”, DB পর্যন্ত যায় না; (২) DB-তে conditional update শেষ রক্ষাকবচ; (৩) চরম ক্ষেত্রে waiting room। সাধারণ দিনে এগুলো দরকার নেই — শুধু hotspot শনাক্ত হলে চালু।' },
            { q: 'Search-এ দাম ৫,০০০ টাকা দেখাল, hold-এর সময় ৫,৫০০ — কীভাবে সামলাবেন?', a: 'Dynamic pricing-এ দাম বদলায়, আর search cache পুরনো হতে পারে। Hold-এর সময় দাম নতুন করে হিসাব করে hold-এ **lock** করা হয় (hold-এর মেয়াদ পর্যন্ত সেই দাম)। দাম বেড়ে গেলে ইউজারকে স্পষ্টভাবে দেখিয়ে সম্মতি নেওয়া — নীরবে বেশি কাটা নয়। Search cache-এর TTL ছোট রাখা আর দামের বড় পরিবর্তনে cache invalidation ইভেন্ট।' },
            { q: 'এয়ারলাইনের inventory বাইরের GDS-এ। তাদের API ধীর ও rate-limited — কী করবেন?', a: 'Search-এর জন্য ভাড়া ও availability cache (কয়েক মিনিট TTL), জনপ্রিয় রুটের জন্য আগে থেকে refresh। Booking-এর সময় সবসময় live কল — cached তথ্যে কখনো ticket নয়। GDS কলে timeout, retry (idempotent PNR reference সহ) ও circuit breaker। Hold (PNR) তৈরি করে আমাদের DB-তে saga স্টেট রাখা; পেমেন্ট ব্যর্থ হলে PNR বাতিল (compensation)।' },
            { q: 'বাতিল করলে inventory ফেরত — কিন্তু refund ব্যর্থ হলে?', a: 'বাতিলকে একটা saga হিসেবে: (১) booking স্টেট cancelled_pending_refund, inventory ফেরত (এক transaction-এ); (২) refund রিকোয়েস্ট outbox দিয়ে payment সার্ভিসে; (৩) সফল হলে cancelled। Refund ব্যর্থ হলে retry backoff সহ, কয়েকবার পরে manual queue। Inventory ফেরত আর refund আলাদা — একটার ব্যর্থতা অন্যটাকে আটকায় না, কিন্তু স্টেট দেখে সবসময় বোঝা যায় কী বাকি।' },
          ],
        },
        { t: 'h3', text: 'Online Judge — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Python আর C++-এর জন্য একই time limit কি ন্যায্য?', a: 'সাধারণত না — অনেক judge ভাষাভেদে multiplier দেয় (যেমন Python-এ ৩–৫ গুণ), অথবা সমস্যার সেটার নিশ্চিত করে যে ধীর ভাষাতেও সঠিক algorithm সময়ে চলে। কিছু প্ল্যাটফর্ম কোনো multiplier দেয় না, প্রতিযোগীকে দ্রুত ভাষা বেছে নিতে উৎসাহ দেয়। এটা নীতিগত সিদ্ধান্ত; সিস্টেমে প্রতি (problem, language) সীমা রাখার ব্যবস্থা থাকা উচিত।' },
            { q: 'কনটেস্টে plagiarism (কপি) কীভাবে ধরবেন?', a: 'কনটেস্ট শেষে batch job: প্রতিটি সমস্যার accepted submission-গুলো normalize (comment, whitespace, variable নাম বাদ) করে token-ভিত্তিক মিল (MOSS-এর মতো winnowing fingerprint) হিসাব। মিল বেশি এমন জোড়া মানুষ পর্যালোচনা করে। Real-time-এ নয়, কারণ এটা ভারী এবং ভুল ধরা হলে মানুষের সিদ্ধান্ত লাগে।' },
            { q: 'Interactive problem (judge-এর সাথে প্রশ্নোত্তর) কীভাবে চালাবেন?', a: 'ইউজারের প্রোগ্রাম আর judge-এর interactor প্রোগ্রাম দুটো আলাদা sandbox-এ, একটার stdout অন্যটার stdin-এ pipe। সময় মাপা হয় ইউজারের প্রোগ্রামের CPU time। Interactor-কে বিশ্বাস করা হলেও এটাও sandbox-এ চলে। Deadlock (দুজনেই অপেক্ষা) ধরতে wall-time সীমা।' },
            { q: 'Standings-এ ৩০ হাজার জন, প্রতি রায়ে আপডেট, আর হাজারো মানুষ refresh করছে — কীভাবে?', a: 'Redis sorted set-এ score = solved × বড় সংখ্যা − penalty, তাই ZREVRANGE দিয়ে র‍্যাঙ্ক। কিন্তু হাজারো দর্শক প্রতি সেকেন্ডে পুরো তালিকা চাইলে Redis-ও চাপে। তাই standings-এর পেজগুলো প্রতি ৫–১০ সেকেন্ডে একবার render করে CDN-এ ছোট TTL দিয়ে রাখা — সবাই cached কপি পায়। নিজের র‍্যাঙ্ক আলাদা ছোট API (ZREVRANK)।' },
          ],
        },
        { t: 'h3', text: 'Live Comments — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'কোন gateway-তে কোন স্ট্রিমের দর্শক আছে — এটা কীভাবে জানবেন?', a: 'প্রতিটি gateway মেমরিতে `stream_id → local connection তালিকা` রাখে। কোনো স্ট্রিমের প্রথম দর্শক এলে gateway pub/sub-এ সেই স্ট্রিমের topic-এ subscribe করে, শেষ দর্শক গেলে unsubscribe। তাই কেন্দ্রীয় কোনো “কে কোথায়” টেবিল লাগে না — pub/sub-ই দেখে কোন gateway আগ্রহী। BPL-এর মতো বিশাল স্ট্রিমে প্রায় সব gateway-ই subscribe থাকবে।' },
            { q: 'একাধিক ম্যাচ একসাথে চলছে, একটায় ২০ লাখ আর অন্যটায় ২ হাজার দর্শক — sampler কি একই নিয়মে?', a: 'না। ছোট স্ট্রিমে সব কমেন্টই দেখানো যায় (সেকেন্ডে ১০টার কম), তাই নমুনা লাগে না; batch interval-ও ছোট করা যায়। Sampler-এর নিয়ম হওয়া উচিত হার-নির্ভর: কমেন্ট হার ≤ সীমা হলে সব, বেশি হলে নমুনা। আর বিশাল স্ট্রিমের জন্য আলাদা ক্ষমতা বা dedicated নোড।' },
            { q: 'দর্শক “Top comments” আর “All comments” দুটো ট্যাব চায় — ডিজাইন কী বদলায়?', a: '“All” = বর্তমান live নমুনা (বা ছোট স্ট্রিমে সব)। “Top” = লাইক/রিপ্লাই অনুযায়ী র‍্যাঙ্ক — একটা আলাদা aggregator প্রতি কয়েক সেকেন্ডে শেষ কয়েক মিনিটের কমেন্টের score হিসাব করে top ২০ বের করে, সেটা আলাদা topic-এ বা poll-যোগ্য cached endpoint-এ। লাইক কাউন্টও রিঅ্যাকশনের মতো aggregate করা।' },
          ],
        },
        {
          t: 'solved',
          company: 'LinkedIn',
          year: '২০১৮ (প্রকাশ্য বক্তৃতা)',
          title: 'Live video-তে সেকেন্ডে লাখো like ও comment ছড়ানো',
          problem: 'LinkedIn Live-এ বড় সম্প্রচারে অনেক দর্শকের কাছে like ও comment প্রায় সাথে সাথে পৌঁছাতে হতো।',
          impact: 'প্রতিটি ইভেন্ট প্রতিটি দর্শকের কাছে কেন্দ্রীয়ভাবে পাঠালে fan-out অসম্ভব রকম বড় হয়।',
          solution: 'QCon-এ প্রকাশ্য বক্তৃতা (“Streaming a Million Likes/Second”) অনুযায়ী: ক্লায়েন্টের সাথে persistent connection (Server-Sent Events), প্রতিটি frontend নোড মেমরিতে রাখে কোন connection কোন live video দেখছে, আর একটা dispatcher স্তর শুধু আগ্রহী frontend নোডগুলোতেই ইভেন্ট পাঠায় — তারপর নোড local-ভাবে নিজের connection-গুলোতে ছড়ায়।',
          result: 'দুই স্তরের fan-out (dispatcher → নোড → connection) দিয়ে নোড যোগ করে অনুভূমিকভাবে scale — আমাদের BPL ডিজাইনের gateway-subscription ধারণার মতোই।',
          concepts: ['fan-out tree', 'SSE', 'in-memory subscription', 'horizontal scaling'],
        },
        {
          t: 'solved',
          company: 'DoorDash',
          year: '২০২০ (প্রকাশ্য ব্লগ)',
          title: 'Dasher dispatch — শুধু কাছের নয়, সঠিক সময়ের rider',
          problem: 'Food delivery-তে rider (Dasher) খুব আগে পৌঁছালে রেস্টুরেন্টে অপেক্ষা, দেরিতে পৌঁছালে খাবার ঠান্ডা — আর একই সাথে হাজারো অর্ডার ও Dasher মেলাতে হয়।',
          impact: 'অদক্ষ assignment মানে বেশি ডেলিভারি সময়, কম Dasher আয় আর বেশি খরচ।',
          solution: 'কোম্পানির প্রকাশ্য engineering ব্লগ অনুযায়ী তাদের dispatch ব্যবস্থা ML মডেল দিয়ে খাবার তৈরির সময় ও ভ্রমণ সময় অনুমান করে, তারপর একটা optimization স্তর (mixed-integer programming ধরনের) অপেক্ষমাণ অর্ডার ও Dasher-দের মধ্যে assignment ও কখন dispatch করা হবে তা ঠিক করে।',
          result: 'ধারণাটা — অনুমান (prediction) আর সিদ্ধান্ত (optimization) আলাদা স্তর — এখন food delivery ডিজাইন আলোচনার মানক অংশ।',
          concepts: ['batch matching', 'prep-time prediction', 'optimization', 'ETA'],
        },
        { t: 'h', text: 'স্কোরিং রুব্রিক' },
        {
          t: 'table',
          head: ['দিক', 'দুর্বল', 'ভালো', 'চমৎকার'],
          rows: [
            ['কঠিন অংশ শনাক্ত', 'সব CRUD-এ সমান সময় দিয়েছেন', 'মূল সমস্যা চিহ্নিত করেছেন', 'প্রথম ১০ মিনিটেই বলেছেন “কঠিন অংশ X” এবং সময় সেভাবে ভাগ করেছেন'],
            ['Estimation', 'সংখ্যা দিয়েছেন কিন্তু কোনো সিদ্ধান্তে ব্যবহার হয়নি', 'Peak হিসাব (ইফতার, কনটেস্টের শেষ, ছক্কা)', 'সংখ্যা থেকে ডিজাইন বদলেছেন — যেমন fan-out ১,০০০ কোটি দেখে নমুনা'],
            ['Concurrency', 'Double booking / double assignment উল্লেখ নেই', 'Conditional update বা lock', 'Multi-row atomicity, hold expiry-র race, idempotency key — সবকটা'],
            ['Domain বোঝা', 'সাধারণ টেমপ্লেট', 'Prep time, overbooking, CPU time-এর মতো বিষয় এনেছেন', 'ব্যবসায়িক নীতি ও ইঞ্জিনিয়ারিং আলাদা করেছেন (overbooking নীতি, ভাষাভেদে time limit)'],
            ['নিরাপত্তা', 'Untrusted code/ইনপুট নিয়ে চিন্তা নেই', 'Sandbox, rate limit, moderation', 'Defence in depth — namespace + cgroup + seccomp, fail-open/closed যুক্তিসহ'],
            ['Failure handling', 'শুধু happy path', 'প্রধান ব্যর্থতা (worker crash, callback হারানো)', 'Degradation পরিকল্পনা (বৃষ্টিতে, queue জমলে, gateway মরলে) ও reconciliation'],
          ],
        },
        {
          t: 'note',
          kind: 'info',
          title: 'সংযোগ',
          text: 'Geospatial ও H3 (লেভেল ৭), realtime communication ও WebSocket (লেভেল ৪), idempotency ও saga (লেভেল ৪–৫), graceful degradation (লেভেল ৬) — এই সেটে সরাসরি কাজে লেগেছে।',
        },
      ],
      interview: [
        { q: 'Food delivery-তে greedy “সবচেয়ে কাছের rider” কেন যথেষ্ট নয়?', a: 'Greedy প্রতিটি অর্ডারকে আলাদাভাবে দেখে — এখনকার অর্ডারের জন্য সবচেয়ে কাছের rider নিলে ঠিক পরের অর্ডারের জন্য আর কেউ কাছে না-ও থাকতে পারে। আর খাবার ১৮ মিনিট পরে তৈরি হলে কাছের rider সাথে সাথে পাঠানো অপচয়। Batch matching কয়েক সেকেন্ডের অর্ডার ও rider একসাথে দেখে মোট খরচ কমায়, আর dispatch timing rider-এর অপেক্ষা কমায়। বিনিময়ে প্রতিটি অর্ডারে ১০–২০ সেকেন্ড বাড়তি দেরি।' },
        { q: 'হোটেলের ৩ রাতের বুকিং-এ double booking কীভাবে ঠেকাবেন?', a: 'Inventory = (hotel, room_type, date) row, প্রতিটিতে total ও reserved। এক transaction-এ তিনটা row-তে `UPDATE ... SET reserved = reserved + 1 WHERE ... AND reserved < total` — affected row তিন না হলে rollback। DB নিজেই প্রতিটি row-তে lock নেয়, তাই দুটো concurrent রিকোয়েস্ট একই শেষ রুম পায় না। সাথে idempotency key, যাতে retry দ্বিতীয় বুকিং না বানায়।' },
        { q: 'Online judge-এ wall time না মেপে CPU time কেন মাপা হয়?', a: 'Wall time নির্ভর করে নোডে আর কী চলছে, disk I/O, scheduling-এর উপর — একই কোড ব্যস্ত নোডে TLE পেতে পারে, যেটা অন্যায্য। CPU time মাপে প্রোগ্রাম আসলে কতক্ষণ CPU ব্যবহার করল, যা অনেক স্থির। তবে wall time-এরও একটা উঁচু সীমা থাকে (CPU সীমার কয়েক গুণ), নইলে `sleep` করা বা input-এর জন্য অপেক্ষা করা প্রোগ্রাম চিরকাল slot আটকে রাখবে।' },
        { q: 'Live comment-এ ২০ লাখ দর্শকের fan-out কীভাবে সম্ভব করবেন?', a: 'প্রথমত, যা পাঠাবেন তা কমান — মানুষ সেকেন্ডে ~১০টার বেশি কমেন্ট পড়তে পারে না, তাই প্রতি সেকেন্ডে একটা নমুনা batch আর রিঅ্যাকশন শুধু কাউন্ট। দ্বিতীয়ত, fan-out গাছ: sampler → pub/sub → কয়েক ডজন gateway (প্রতিটি স্ট্রিমে একবার subscribe) → প্রতিটি gateway নিজের হাজারো connection-এ। ফলে কেন্দ্রীয় স্তরে মেসেজ খুব কম, ভার gateway-গুলোর মধ্যে ভাগ হয় এবং gateway যোগ করে scale হয়।' },
        { q: 'Hold-এর মেয়াদ শেষ হওয়া আর পেমেন্ট confirm একসাথে ঘটলে কী হয়?', a: 'Race: expiry worker inventory ফেরত দিচ্ছে, একই সময়ে পেমেন্ট সফল হয়ে booking confirm করছে। দুটোই conditional update দিয়ে করতে হবে — `UPDATE holds SET status=\'expired\' WHERE id=? AND status=\'active\'` আর `... SET status=\'confirmed\' WHERE id=? AND status=\'active\'`। যেটা আগে সফল হয় সেটাই জেতে। Confirm হারলে (hold ইতিমধ্যে expired) আবার inventory নেওয়ার চেষ্টা, না পেলে refund।' },
        { q: 'Code judge-এর worker মাঝপথে crash করলে submission কি হারিয়ে যায়?', a: 'না, যদি queue-তে ack রায় লেখার পরে হয়। Worker কাজ নেয় কিন্তু ack দেয় না; crash হলে visibility timeout শেষে কাজটা আবার queue-তে দৃশ্যমান হয়, আরেক worker নেয়। একই submission দুবার চলতে পারে, তাই রায় লেখা idempotent বা conditional (status=judging ও attempt নম্বর মিললে)। একটা submission বারবার worker crash করালে (যেমন judge-এর বাগ) কয়েকবার পরে আলাদা queue-তে সরিয়ে মানুষ দেখে।' },
        { q: 'Booking সিস্টেমে search-কে eventual consistent রাখা কেন গ্রহণযোগ্য?', a: 'Search-এর ট্রাফিক বুকিং-এর ১০০–২০০ গুণ; প্রতিটি search-এ মূল DB-তে live availability চেক করলে DB ধসে পড়বে। আর search-এ দেখানো তথ্য চূড়ান্ত নয় — বুকিং-এর সময় DB-তে conditional update-ই সত্য নির্ধারণ করে। তাই কয়েক সেকেন্ড পুরনো cache-এর ঝুঁকি শুধু মাঝে মাঝে “দুঃখিত, এইমাত্র শেষ হয়েছে” বার্তা, double booking নয়।' },
      ],
      takeaways: [
        'Product সমস্যায় প্রথমেই “কঠিন অংশ” চিহ্নিত করুন — সময়ের বেশিরভাগ সেখানে দিন, CRUD অংশ দ্রুত শেষ করুন',
        'Food delivery: prep-time অনুমান + সঠিক সময়ে dispatch + zone-ভিত্তিক batch matching ও stacking; order স্টেট conditional transition',
        'Booking: (room_type, date) inventory, multi-row conditional update এক transaction-এ, TTL hold, search আলাদা ও eventual',
        'Online judge: submit ও judge queue দিয়ে আলাদা, শক্ত sandbox (namespace + cgroup + seccomp), CPU time, Little’s law দিয়ে capacity',
        'Live comments: মানুষের পড়ার সীমাকে ডিজাইনের সীমা বানান — নমুনা batch, রিঅ্যাকশন কাউন্ট, gateway-স্তরের fan-out গাছ, ভিডিওর সময়ের সাথে মেলানো',
      ],
      quiz: [
        {
          q: 'Food delivery-তে rider-কে অর্ডার আসামাত্র না পাঠিয়ে কিছুটা দেরিতে dispatch করার মূল কারণ?',
          options: ['সার্ভারের লোড কমানো', 'খাবার তৈরির সময়ের সাথে মিলিয়ে rider-এর রেস্টুরেন্টে অপেক্ষা কমানো', 'কাস্টমারকে অপেক্ষা করানো', 'Rider-এর ব্যাটারি বাঁচানো'],
          answer: 1,
          why: 'Prep time ১৮ মিনিট হলে এখনই পাঠানো rider ১৫ মিনিট বসে থাকবে; সেই সময়ে সে আরেকটা ডেলিভারি করতে পারত।',
        },
        {
          q: '৩ রাতের হোটেল বুকিং-এর conditional UPDATE-এ affected rows ২ এল। এর মানে কী এবং কী করবেন?',
          options: ['সফল, commit', 'এক রাতে রুম নেই — পুরো transaction rollback', 'আবার চেষ্টা করব যতক্ষণ না ৩ হয়', '২ রাত বুক করে দেব'],
          answer: 1,
          why: 'একটা রাতে `reserved < total` শর্ত মেলেনি, অর্থাৎ ভরা। বুকিং হয় পুরোটা নয়তো কিছুই না — rollback।',
        },
        {
          q: 'Online judge-এ fork bomb ঠেকানোর সবচেয়ে সরাসরি উপায়?',
          options: ['Time limit কমানো', 'cgroup-এ process সংখ্যার সীমা (pids.max)', 'Output size সীমা', 'কোডে "fork" শব্দ খোঁজা'],
          answer: 1,
          why: 'Fork bomb process সংখ্যা সূচকীয়ভাবে বাড়ায়; pids সীমা kernel স্তরে নতুন process তৈরি আটকে দেয়।',
        },
        {
          q: 'কনটেস্টে peak-এ ১০০ submission/s আসে, প্রতিটিতে গড়ে ৬ CPU-সেকেন্ড লাগে। Little’s law অনুযায়ী একসাথে কতগুলো core ব্যস্ত থাকবে?',
          options: ['~১৬', '~১০০', '~৬০০', '~৬,০০০'],
          answer: 2,
          why: 'একসাথে চলমান কাজ = আগমনের হার × সময় = ১০০ × ৬ = ৬০০।',
        },
        {
          q: 'BPL live comment-এ প্রতিটি দর্শককে প্রতি সেকেন্ডে সর্বোচ্চ ১০টা কমেন্টের নমুনা পাঠানোর পেছনের যুক্তি?',
          options: ['Moderation সহজ হয়', 'মানুষ এর বেশি পড়তে পারে না, আর fan-out খরচ বহুগুণ কমে', 'আইনি বাধ্যবাধকতা', 'Kafka এর বেশি নিতে পারে না'],
          answer: 1,
          why: 'সব কমেন্ট পাঠানো হলে ডেলিভারি হাজার কোটিতে পৌঁছায় অথচ দর্শক তা পড়তেই পারে না।',
        },
        {
          q: 'লাইভ ভিডিও ২০ সেকেন্ড পিছিয়ে চলে। উইকেটের spoiler ঠেকাতে live comment-এ কী করা যায়?',
          options: ['কমেন্ট বন্ধ রাখা', 'প্রতিটি কমেন্টে timestamp রেখে client player-এর সময়ের সাথে মিলিয়ে দেখানো', 'ভিডিও দ্রুত চালানো', 'শুধু ইমোজি অনুমতি দেওয়া'],
          answer: 1,
          why: 'Client buffer থেকে কমেন্ট তখনই দেখায় যখন player সেই মুহূর্তে পৌঁছায় — কমেন্ট ও ভিডিও একসাথে।',
        },
        {
          q: 'হোটেল বুকিং-এ search-কে cache থেকে (কয়েক সেকেন্ড পুরনো) সার্ভ করার সবচেয়ে খারাপ ফল কী?',
          options: ['Double booking', 'মাঝে মাঝে search-এ খালি দেখিয়ে hold-এর সময় “আর নেই”', 'পেমেন্ট দুবার কাটা', 'ডেটা হারানো'],
          answer: 1,
          why: 'চূড়ান্ত সিদ্ধান্ত DB-র conditional update-এ, তাই double booking হয় না — শুধু ইউজার অভিজ্ঞতায় সামান্য হতাশা।',
        },
      ],
    },
    {
      id: 'practice-problems-6',
      after: 'practice-problems-3',
      title: 'প্র্যাকটিস সেট ৬: Stock Exchange, Wallet Ledger, Flash-sale Coupon, Fraud Detection',
      summary: 'টাকা ও ট্রেডিং-এর চারটি সমস্যা — order matching engine, double-entry ledger প্ল্যাটফর্ম, সীমিত বাজেটের কুপন আর real-time fraud scoring',
      minutes: 60,
      tags: ['practice', 'interview', 'fintech', 'consistency', 'streaming'],
      stage: 'advanced',
      blocks: [
        { t: 'h', text: 'এই সেটে কী অনুশীলন হবে' },
        {
          t: 'p',
          text: 'টাকা জড়িত সিস্টেমে ভুলের দাম সবচেয়ে বেশি: একটা ভুল ট্রেড, একটা হারানো লেনদেন বা বাজেটের বাইরে চলে যাওয়া কুপন সরাসরি আর্থিক ক্ষতি ও আইনি ঝামেলা। তাই এই সেটে বারবার আসবে **determinism** (একই ইনপুটে একই ফল), **append-only রেকর্ড**, **idempotency**, **reconciliation** আর **ঝুঁকি-ভিত্তিক fail-open/fail-closed সিদ্ধান্ত**।\n\nসেট ১-এর wallet transfer সমস্যা এখানে আরো বড় পরিসরে ফিরে এসেছে — একটা পুরো ledger প্ল্যাটফর্ম হিসেবে। আগে সেটা না করে থাকলে আগে সেটা করুন।',
        },
        {
          t: 'note',
          kind: 'warn',
          title: 'টাকার সিস্টেমে তিনটি অলঙ্ঘনীয় নিয়ম',
          text: '(১) টাকা কখনো float-এ নয় — সবসময় ছোট একক (পয়সা) integer-এ। (২) আর্থিক রেকর্ড কখনো update বা delete নয় — ভুল ঠিক করতে নতুন উল্টো entry। (৩) প্রতিটি টাকা-নড়ানো API idempotent — retry যেন কখনো দ্বিতীয় লেনদেন না বানায়।',
        },

        { t: 'h', text: 'সমস্যা ১: Stock Exchange — Order Matching Engine' },
        {
          t: 'p',
          text: 'একটা stock exchange-এর মূল অংশ ডিজাইন করুন: broker-রা buy ও sell order পাঠায় (limit ও market), exchange **price-time priority** মেনে মিলিয়ে ট্রেড তৈরি করে, order বাতিল করা যায়, আর সবাই রিয়েল-টাইমে market data (সর্বশেষ দাম, order book-এর গভীরতা) পায়। ধরা যাক একটা মাঝারি আকারের exchange — কয়েকশো listed কোম্পানি।',
        },
        {
          t: 'list',
          items: [
            'কতগুলো symbol? Peak-এ সেকেন্ডে কত order (নতুন + বাতিল)?',
            'Matching-এর latency লক্ষ্য কত — ms নাকি µs?',
            'দুটো order একই দামে — কে আগে মিলবে? সময় কে নির্ধারণ করে?',
            'Matching engine crash করলে কোনো order বা ট্রেড হারানো চলবে?',
            'Pre-trade risk check (ক্রেতার যথেষ্ট টাকা আছে কিনা) কে করবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'প্রতিটি symbol-এর **order book** মেমরিতে রাখুন: buy দিক দাম অনুযায়ী বড় থেকে ছোট, sell দিক ছোট থেকে বড়; প্রতিটি দামের স্তরে একটা FIFO queue (আগে আসা আগে মিলবে)। সাথে `order_id → queue-র node` একটা hash map, যাতে cancel O(1)। একটা symbol-এর সব কাজ **একটা thread**-এ — lock নেই, ক্রম স্বয়ংক্রিয়ভাবে নির্ধারিত।' },
            { q: 'হিন্ট ২', a: 'Engine যদি deterministic হয় (একই ক্রমের ইনপুটে একই আউটপুট), তবে টেকসই রাখার জন্য শুধু **ইনপুটের ক্রম** টেকসই রাখলেই চলে। একটা **sequencer** প্রতিটি order-কে একটা ক্রমিক নম্বর দেয় ও journal-এ লেখে (এবং standby-তে replicate করে), তারপর engine প্রসেস করে। Crash হলে standby একই journal replay করে ঠিক একই অবস্থায় পৌঁছায়।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** limit/market order, cancel, (ঐচ্ছিক) modify; price-time priority; ট্রেড রিপোর্ট broker-কে; market data feed; সম্পূর্ণ audit trail; ন্যায্যতা (একই নিয়ম সবার জন্য)। NFR: matching latency p99 < ১ ms (বড় exchange-গুলো µs স্তরে); কোনো গৃহীত order হারাবে না; deterministic; failover সেকেন্ডের মধ্যে। বাইরে: clearing ও settlement (T+n, আলাদা ব্যবস্থা)।\n\n**Estimation (ধরা যাক):** ৫০০ symbol; peak ৫০,০০০ order/s (নতুন + cancel মিলিয়ে), ট্রেড ~৫,০০০/s। প্রতি order ~১০০ byte → ৫ MB/s journal — সহজ। জনপ্রিয় ১০টা symbol মোট ট্রাফিকের ৫০% → সবচেয়ে ব্যস্ত symbol-এ ~৫,০০০–১০,০০০ order/s, একটা thread-এ µs-স্তরের প্রসেসিং-এ এটা খুব সম্ভব। Order book মেমরিতে: প্রতি symbol-এ কয়েক হাজার খোলা order × ১০০ byte = নগণ্য।\n\n**API (broker-এর দিকে):** সাধারণত FIX protocol বা binary protocol, TCP session-এ: `NewOrder{client_order_id, symbol, side, type, price, qty}` → `Ack{exchange_order_id, seq}` · `Cancel{exchange_order_id}` · `ExecutionReport{trade_id, price, qty, remaining}`। Market data: multicast/UDP feed — incremental আপডেট + নিয়মিত snapshot।\n\n**Data model:** মেমরিতে: `OrderBook{bids: TreeMap<price, Level>, asks: TreeMap<price, Level>}`, `Level{price, FIFO list of orders, total_qty}`, `orders: HashMap<id, node>`। দাম integer tick-এ (যেমন পয়সা)। টেকসই: **input journal** (seq, timestamp, order event) — append-only; output ইভেন্ট (ট্রেড, ack) আলাদা log-এ, যেখান থেকে DB, market data, surveillance পড়ে।\n\n**Architecture:** Broker → Gateway (session, authentication, throttling, মৌলিক validation) → Risk check (broker-এর সীমা) → **Sequencer** (ক্রমিক নম্বর, journal-এ লেখা, standby-তে replicate) → **Matching engine** (symbol অনুযায়ী shard, প্রতিটি single-threaded) → Output bus → Execution report gateway, Market data publisher, Trade store (DB), Surveillance।\n\n**Deep dive:** (১) **Matching algorithm:** নতুন buy limit order দাম P → sell দিকের সবচেয়ে কম দাম ≤ P থাকা পর্যন্ত FIFO থেকে মেলাও, প্রতি মিলে trade (দাম = resting order-এর দাম); বাকি থাকলে buy book-এ বসাও। Market order = কোনো দাম সীমা নেই, বাকি থাকলে বাতিল (বা নীতি অনুযায়ী)। (২) **কেন single thread:** lock ও context switch নেই, CPU cache গরম থাকে, আর ক্রম = প্রসেসিং ক্রম — ন্যায্যতা ও determinism সহজ। (৩) **Durability বনাম latency:** প্রতিটি order disk-এ fsync করলে ধীর; তাই journal standby-র **মেমরিতে** replicate হলেই ack (দুটো মেশিন একসাথে মরার সম্ভাবনা কম), disk-এ async/batch। (৪) **Market data:** প্রতিটি book পরিবর্তনের incremental বার্তা সিকোয়েন্স নম্বরসহ; ক্লায়েন্ট gap দেখলে snapshot চায়। (৫) **ন্যায্যতা:** সব broker-এর gateway থেকে engine পর্যন্ত সমান পথ; কিছু exchange co-location নিয়ম ও সমান দৈর্ঘ্যের তার পর্যন্ত ব্যবহার করে।\n\n**Trade-off:** Single-threaded engine একটা symbol-এর throughput-কে এক core-এ সীমিত রাখে — কিন্তু সেটা যথেষ্ট, আর symbol shard করে মোট scale। Memory-replication-এ ack দ্রুত কিন্তু দুই মেশিন একসাথে হারালে (বিদ্যুৎ বিভ্রাট) শেষ কয়েক ms-এর ঝুঁকি — তাই আলাদা power/rack। Multicast দ্রুত ও ন্যায্য (সবাই একসাথে পায়) কিন্তু UDP — হারানো প্যাকেট পুনরুদ্ধারের ব্যবস্থা লাগে।\n\n**Failure handling:** (১) Primary engine crash → standby ইতিমধ্যে journal replay করে চলছে (hot standby), শেষ seq থেকে দায়িত্ব নেয়; broker-রা reconnect করে seq দিয়ে হারানো execution report চায়। (২) Gateway-broker সংযোগ বিচ্ছিন্ন → **cancel-on-disconnect** নীতি (broker বেছে নিতে পারে) যাতে অভিভাবকহীন order বাজারে না থাকে। (৩) দামের অস্বাভাবিক লাফ → **circuit breaker / trading halt** (দামের সীমা ছাড়ালে নির্দিষ্ট সময় ট্রেডিং বন্ধ)। (৪) ভুল order (fat finger: ১০০-এর বদলে ১,০০,০০০) → gateway-তে দাম ও পরিমাণের যৌক্তিক সীমা। (৫) পুরো সাইট বিপর্যয় → অন্য ডেটা সেন্টারে DR সাইট, journal async replicate; তখন ট্রেডিং বন্ধ করে সমন্বয় করা গ্রহণযোগ্য।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Broker সিস্টেম', sub: 'FIX / binary', kind: 'client' }],
            [{ label: 'Order Gateway', sub: 'session, validation, throttle', kind: 'gateway' }, { label: 'Pre-trade Risk', sub: 'broker সীমা', kind: 'service' }],
            [{ label: 'Sequencer + Journal', sub: 'ক্রমিক নম্বর, standby-তে replicate', kind: 'queue' }],
            {
              label: 'Matching engines (symbol অনুযায়ী shard, single-threaded)',
              nodes: [
                { label: 'Engine A–F', sub: 'primary', kind: 'service' },
                { label: 'Engine G–M', sub: 'primary', kind: 'service' },
                { label: 'Hot standby', sub: 'একই journal replay', kind: 'service' },
              ],
            },
            [{ label: 'Market Data Publisher', sub: 'multicast', kind: 'worker' }, { label: 'Execution Reports', kind: 'worker' }, { label: 'Trade Store', sub: 'audit, clearing-এর জন্য', kind: 'db' }],
          ],
          caption: 'আমাদের ডিজাইন — ইনপুটের ক্রম টেকসই করলেই deterministic engine-এর পুরো অবস্থা পুনর্গঠন করা যায়',
        },
        {
          t: 'code',
          lang: 'text',
          code: 'on NewOrder(o) where o.side = BUY, o.type = LIMIT:\n  while o.qty > 0 and asks not empty and asks.bestPrice() <= o.price:\n    level = asks.bestLevel()\n    resting = level.head()              # oldest order at best price (time priority)\n    fill = min(o.qty, resting.qty)\n    emit Trade(price = resting.price, qty = fill, buy = o.id, sell = resting.id)\n    o.qty -= fill; resting.qty -= fill\n    if resting.qty == 0: level.popHead(); index.remove(resting.id)\n    if level.empty(): asks.removeLevel(level.price)\n  if o.qty > 0:\n    bids.level(o.price).append(o); index.put(o.id, node)   # rest on book\n\non Cancel(id): node = index.remove(id); node.level.unlink(node)   # O(1)',
        },

        { t: 'h', text: 'সমস্যা ২: Digital Wallet Ledger প্ল্যাটফর্ম' },
        {
          t: 'p',
          text: 'bKash বা Nagad-এর মতো একটা মোবাইল ফিন্যান্সিয়াল সার্ভিসের **ledger প্ল্যাটফর্ম** ডিজাইন করুন — যেটা শুধু send money নয়, cash-in (এজেন্টের কাছে টাকা জমা), cash-out, মার্চেন্ট পেমেন্ট, বিল পে, ফি ও কমিশন — সব পণ্যের টাকা নড়াচড়ার একমাত্র সত্যের উৎস। প্রতিটি পয়সার হিসাব মিলতে হবে, নিয়ন্ত্রক সংস্থা যেকোনো সময় যেকোনো লেনদেনের ইতিহাস চাইতে পারে, আর ব্যাংকের সাথে দৈনিক হিসাব মেলাতে হবে।',
        },
        {
          t: 'list',
          items: [
            'কতগুলো পণ্য (product) এই ledger ব্যবহার করবে? দৈনিক লেনদেন ও peak?',
            'একটা লেনদেনে কি দুইয়ের বেশি পক্ষ থাকতে পারে (গ্রাহক, মার্চেন্ট, ফি, এজেন্ট কমিশন)?',
            'ব্যালান্স কি সবসময় তাৎক্ষণিক সঠিক হতে হবে? Pending (hold) টাকার ধারণা আছে?',
            'বড় মার্চেন্ট বা ফি অ্যাকাউন্টে সেকেন্ডে হাজারো credit — একটা row-তে কীভাবে?',
            'ব্যাংকের হিসাবের সাথে না মিললে কী হবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'Ledger-কে পণ্য থেকে আলাদা করুন। পণ্য (send money, bill pay) শুধু বলে “এই **journal entry** লেখো” — যেখানে কয়েকটা **posting** থাকে (account, amount, debit/credit) আর সব posting-এর যোগফল শূন্য। Ledger শুধু নিশ্চিত করে: যোগফল শূন্য, অ্যাকাউন্টে যথেষ্ট টাকা, idempotent, append-only।' },
            { q: 'হিন্ট ২', a: 'ব্যালান্স দুই রকম: **posted** (চূড়ান্ত) আর **available** (posted − hold)। Hot account (ফি, বড় মার্চেন্ট)-এর জন্য একটা row-এ সব আপডেট না করে কয়েকটা **sub-account**-এ ভাগ করুন, অথবা credit-গুলো ছোট batch-এ জমিয়ে প্রয়োগ করুন — credit-এ ব্যালান্স চেক লাগে না, তাই এটা নিরাপদ।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** journal entry তৈরি (বহু-পক্ষ posting), hold/authorize → capture/release, ব্যালান্স (posted ও available), অ্যাকাউন্ট statement, উল্টো entry (reversal); প্রতিটি API idempotent; পূর্ণ audit; দৈনিক reconciliation। NFR: strong consistency, কোনো লেনদেন হারাবে না, ৯৯.৯৯% availability, p99 < ২০০ ms।\n\n**Estimation (ধরা যাক):** দিনে ২ কোটি journal entry → গড় ~২৩০ TPS; বেতনের দিন/ঈদে peak ১০ গুণ → **~২,৫০০ TPS**। প্রতি entry গড়ে ৩টা posting (গ্রাহক, প্রাপক, ফি) × ~১৫০ byte → দিনে ~৯ GB, বছরে **~৩.৩ TB** posting — ৫–১০ বছর রাখতে হয় (নিয়ন্ত্রক)। অ্যাকাউন্ট ৫ কোটি+।\n\n**API:** `POST /ledger/entries` `{idempotency_key, type, postings:[{account, amount, direction}], metadata}` → `{entry_id, status}` · `POST /ledger/holds` `{account, amount, expires_at, key}` → `{hold_id}` · `POST /ledger/holds/{id}/capture` · `POST /ledger/holds/{id}/release` · `GET /ledger/accounts/{id}/balance` · `GET /ledger/accounts/{id}/postings?cursor=`।\n\n**Data model (PostgreSQL, account_id দিয়ে shard):** `accounts(id, type [customer|merchant|agent|fee|bank_settlement], currency, status, posted_balance, available_balance, version)` · `entries(id, idempotency_key UNIQUE, type, status, created_at, metadata)` · `postings(id, entry_id, account_id, amount_signed, balance_after, created_at)` — `balance_after` রাখায় statement ও audit সহজ · `holds(id, account_id, amount, status, expires_at)`। সব amount `BIGINT` পয়সায়।\n\n**Architecture:** পণ্য সার্ভিস (Send Money, Merchant Pay, Cash-in, Bill Pay) → Ledger API (idempotency, validation: যোগফল = ০) → Ledger DB shard-গুলো → outbox → Kafka (`ledger.posted`) → statement read model, notification, analytics, fraud, reconciliation।\n\n**Deep dive:** (১) **একই shard-এ entry:** এক transaction-এ সব posting, অ্যাকাউন্টগুলো id-ক্রমে lock, debit অ্যাকাউন্টে `available_balance >= amount` চেক। (২) **Cross-shard entry:** গ্রাহক ও মার্চেন্ট আলাদা shard-এ → saga: প্রথমে debit পক্ষে hold (shard A), তারপর credit (shard B), তারপর hold capture; ব্যর্থ হলে release। মাঝে টাকা একটা **transit/suspense অ্যাকাউন্টে** — যাতে প্রতিটি ধাপেই প্রতিটি shard-এর হিসাব মেলে। (৩) **Hot account:** ফি অ্যাকাউন্টকে ৩২টা sub-account-এ ভাগ (র‍্যান্ডম বা entry_id hash দিয়ে বেছে নেওয়া), রিপোর্টে যোগ; credit-only অ্যাকাউন্টে ব্যালান্স চেক লাগে না, তাই batch-এ প্রয়োগও নিরাপদ। (৪) **Reversal:** ভুল ট্রান্সফার ফেরত = নতুন entry উল্টো posting সহ, মূল entry-র রেফারেন্সসহ — মূল কখনো মোছা হয় না। (৫) **Reconciliation:** (ক) অভ্যন্তরীণ: প্রতিটি অ্যাকাউন্টের balance = তার posting-এর যোগফল, প্রতিটি entry-র যোগফল = ০, সব অ্যাকাউন্টের যোগফল = ০; (খ) বাহ্যিক: ব্যাংকের settlement ফাইলের সাথে আমাদের bank_settlement অ্যাকাউন্টের লেনদেন মিলানো, অমিল হলে exception queue।\n\n**Trade-off:** Balance কলাম রাখা (দ্রুত read, কিন্তু posting-এর সাথে একই transaction-এ আপডেট আবশ্যক) বনাম প্রতিবার posting যোগ করা (সবসময় সঠিক কিন্তু ধীর) — আমরা দুটোই: কলাম + নিয়মিত যাচাই। Cross-shard-এ saga: block হয় না কিন্তু মাঝের অবস্থা দেখা যায় (pending); 2PC: atomic কিন্তু coordinator ব্যর্থ হলে lock আটকে থাকে। Partition-এ consistency অগ্রাধিকার — লেনদেন প্রত্যাখ্যান, ভুল ব্যালান্স নয়।\n\n**Failure handling:** (১) Client timeout ও retry → idempotency_key, আগের ফলাফল ফেরত। (২) Saga-র মাঝে crash → saga স্টেট টেবিল থেকে recovery worker বাকি ধাপ চালায় (সব ধাপ idempotent)। (৩) Hold মেয়াদোত্তীর্ণ → expiry worker release করে। (৪) Shard primary failover → synchronous replica (RPO = ০), চলমান transaction rollback ও retry। (৫) Reconciliation-এ অমিল → স্বয়ংক্রিয় alert, অ্যাকাউন্ট সাময়িক freeze নীতি, কখনো নীরবে “ঠিক” করে দেওয়া নয় — উল্টো entry দিয়ে, অনুমোদনসহ।',
            },
          ],
        },
        {
          t: 'table',
          head: ['লেনদেন', 'Posting (debit −, credit +)', 'যোগফল'],
          rows: [
            ['গ্রাহক A মার্চেন্ট M-কে ১,০০০ টাকা পেমেন্ট, মার্চেন্ট ফি ১.৫%', 'A: −১,০০০ · M: +৯৮৫ · fee_revenue: +১৫', '০'],
            ['এজেন্ট G-র কাছে গ্রাহক B ৫০০ টাকা cash-in', 'G (e-money): −৫০০ · B: +৫০০', '০'],
            ['গ্রাহক C-র ২,০০০ টাকা cash-out, ফি ১৮.৫০ টাকা, এজেন্ট কমিশন ৮ টাকা', 'C: −২,০১৮.৫০ · G: +২,০০৮ · fee_revenue: +১০.৫০', '০'],
            ['ভুল পেমেন্ট ফেরত (reversal)', 'M: −৯৮৫ · fee_revenue: −১৫ · A: +১,০০০', '০'],
          ],
          caption: 'আমাদের উদাহরণের ফি ও কমিশন হার কাল্পনিক — মূল বিষয় প্রতিটি entry-র যোগফল শূন্য',
        },

        { t: 'h', text: 'সমস্যা ৩: Flash Sale-এর Coupon / Promo সিস্টেম' },
        {
          t: 'p',
          text: 'একটা ই-কমার্স সাইটে ১১.১১ সেলের রাত ১২টায় ঘোষণা: “প্রথম ১০,০০০ জন bKash-এ পেমেন্ট করলে ৫০০ টাকা ছাড়, প্রতি জন একবার, ন্যূনতম অর্ডার ২,০০০ টাকা।” সাথে আরো শতাধিক সাধারণ campaign চলছে (ক্যাটেগরি ছাড়, নতুন ইউজার কুপন, ১০ লাখ unique কোড বিতরণ)। ডিজাইন করুন কুপন তৈরি, যাচাই ও redeem করার সিস্টেম — বাজেট কোনোভাবেই ছাড়ানো যাবে না।',
        },
        {
          t: 'list',
          items: [
            'রাত ১২টায় কতজন একসাথে চেকআউটে কুপন চেক করবে?',
            'Generic কোড (সবার জন্য “ELEVEN500”) আর unique কোড (প্রতি জনে আলাদা) — দুটোই লাগবে?',
            'কুপন কখন “খরচ” হবে — cart-এ যোগ করলে, অর্ডার দিলে, নাকি পেমেন্ট সফল হলে?',
            'পেমেন্ট ব্যর্থ হলে কুপন কি ফেরত আসবে?',
            'একজন মানুষ ২০টা account খুলে ২০ বার নিলে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'যাচাই (validate) আর ব্যবহার (redeem) আলাদা। Validate শুধু পড়া — নিয়ম মেলে কিনা (ন্যূনতম অর্ডার, পেমেন্ট মাধ্যম, ক্যাটেগরি) — এটা cache-এ থাকা নিয়ম দিয়ে in-memory, যত খুশি scale। Redeem হলো সীমিত সম্পদ খরচ — এখানে atomic counter ও per-user uniqueness লাগে।' },
            { q: 'হিন্ট ২', a: 'Flash sale সমস্যার (সেট ১) মতোই: সীমিত quota Redis-এ, Lua script-এ এক ধাপে “ইউজার আগে নিয়েছে কিনা + quota > ০ কিনা + কমাও + চিহ্নিত করো”। কিন্তু এখানে redeem দুই ধাপে: অর্ডারে **reserve**, পেমেন্ট সফলে **confirm**, ব্যর্থ বা মেয়াদ শেষে **release** — কারণ পেমেন্ট ব্যর্থ হলে কুপন হারানো অন্যায্য।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** campaign তৈরি (ধরন: flat/percentage/free delivery; শর্ত: ন্যূনতম অর্ডার, ক্যাটেগরি, পেমেন্ট মাধ্যম, নতুন ইউজার; সীমা: মোট সংখ্যা বা মোট বাজেট টাকায়, প্রতি ইউজারে সংখ্যা); generic ও unique কোড; checkout-এ validate ও মূল্য হিসাব; reserve → confirm/release; stacking নিয়ম; অপব্যবহার রোধ। NFR: quota/বাজেট কখনো ছাড়াবে না; validate p99 < ৫০ ms; redeem atomic।\n\n**Estimation (ধরা যাক):** রাত ১২টায় ২০ লাখ ইউজার সক্রিয়, প্রথম মিনিটে চেকআউট পেজে validate কল **~১ লাখ/s** peak (cart আপডেটে বারবার)। Reserve চেষ্টা ~২০,০০০/s প্রথম কয়েক সেকেন্ডে, সফল মাত্র ১০,০০০। Unique কোড: ১০ লাখ × ~৫০ byte = ৫০ MB — নগণ্য। Redemption রেকর্ড দিনে কয়েক লাখ।\n\n**API:** `POST /promotions/validate` `{user_id, cart, payment_method, codes[]}` → `{applicable:[...], discount, reasons}` · `POST /promotions/reserve` `{order_id, user_id, code, idempotency_key}` → `{reservation_id, expires_at}` · `POST /promotions/reservations/{id}/confirm` · `POST /promotions/reservations/{id}/release` · admin: `POST /campaigns`, `POST /campaigns/{id}/codes:generate`।\n\n**Data model:** `campaigns(id, type, value, rules JSON, total_quota, budget_paisa, per_user_limit, starts_at, ends_at, priority, stackable)` · `coupon_codes(code PK, campaign_id, status, assigned_user)` (unique কোডের জন্য) · `redemptions(id, campaign_id, user_id, order_id, status [reserved|confirmed|released], amount, created_at, UNIQUE(campaign_id, user_id) যেখানে per_user_limit = ১)` · Redis: `camp:{id}:remaining`, `camp:{id}:users` (set), `camp:{id}:codes` (unique কোডের list, LPOP দিয়ে বিলি)।\n\n**Architecture:** Checkout → Promotion Service (rule engine, campaign নিয়ম প্রতিটি নোডের মেমরিতে, পরিবর্তনে push) → Redis (quota gate) → Redemption DB (PostgreSQL, চূড়ান্ত রেকর্ড) → outbox ইভেন্ট (finance-এ খরচ হিসাব, analytics)। Order ও Payment সার্ভিসের ইভেন্ট শুনে confirm/release।\n\n**Deep dive:** (১) **Reserve Lua script:** `if SISMEMBER users uid then return ALREADY; if GET remaining <= 0 then return SOLD_OUT; DECR remaining; SADD users uid; return OK` — এক atomic ধাপ। স্টক শূন্য হলে প্রতিটি নোডে local flag, পরের রিকোয়েস্ট Redis পর্যন্তও যায় না। (২) **DB-তে শেষ রক্ষাকবচ:** redemption insert-এ UNIQUE(campaign_id, user_id), আর `UPDATE campaigns SET used = used + 1 WHERE id=? AND used < total_quota` (অথবা নিয়মিত Redis-DB reconciliation)। (৩) **বাজেট টাকায়** (সংখ্যায় নয়, যেমন “মোট ৫০ লাখ টাকা ছাড়” আর percentage ছাড়): প্রতি reserve-এ সর্বোচ্চ সম্ভাব্য ছাড় বাজেট থেকে কাটা (`DECRBY`), confirm-এ আসল পার্থক্য ফেরত। (৪) **Unique কোড:** আগে থেকে তৈরি, র‍্যান্ডম (ক্রমিক নয়, অনুমান করা না যায়), বিভ্রান্তিকর অক্ষর বাদ (0/O, 1/I), check character সহ; Redis list থেকে LPOP-এ বিতরণ। (৫) **Stacking ও অগ্রাধিকার:** নিয়ম engine-এ campaign-গুলো priority অনুযায়ী মূল্যায়ন; “exclusive” campaign অন্যদের সাথে মিলবে না; ইউজারের জন্য সবচেয়ে ভালো সমন্বয় বেছে দেওয়া। (৬) **অপব্যবহার:** ফোন নম্বর যাচাই, device fingerprint ও পেমেন্ট অ্যাকাউন্ট (একই bKash নম্বর) দিয়েও per-limit, নতুন account-এ velocity সীমা।\n\n**Trade-off:** Cart-এ reserve = ইউজার নিশ্চিন্ত, কিন্তু অনেকে cart ফেলে যায় → quota আটকে থাকে (ছোট TTL লাগে); পেমেন্টে reserve = quota দক্ষ ব্যবহার, কিন্তু ইউজার শেষ ধাপে “শেষ হয়ে গেছে” দেখে ক্ষুব্ধ। আমরা অর্ডার দেওয়ার সময় reserve, ১০ মিনিট TTL। কঠোর বাজেট (কখনো ছাড়াবে না) বনাম নমনীয় (০.১% পর্যন্ত বেশি চলবে) — নমনীয় হলে Redis ছাড়াই local counter দিয়ে আরো scale সম্ভব; finance-এর সাথে আগে ঠিক করুন।\n\n**Failure handling:** (১) Redis বন্ধ → flash campaign-এর reserve বন্ধ (fail-closed — বাজেট রক্ষা), কিন্তু checkout চলবে কুপন ছাড়া, স্পষ্ট বার্তাসহ; সাধারণ (সীমাহীন) campaign DB থেকে চলতে পারে। (২) Payment ব্যর্থ ইভেন্ট হারাল → reservation TTL শেষে expiry worker release (Redis-এ INCR ও SREM, DB-তে status)। (৩) Redis ও DB অমিল → প্রতি মিনিটে reconciliation: confirmed + active reserved = total − remaining। (৪) একই reserve রিকোয়েস্ট দুবার → idempotency_key (order_id + campaign)। (৫) ভুল campaign কনফিগ (৫০০-এর বদলে ৫,০০০ টাকা ছাড়) → campaign-এ সর্বোচ্চ ছাড়ের হার্ড সীমা, দুই জনের অনুমোদন, আর kill switch।',
            },
          ],
        },
        {
          t: 'flow',
          steps: [
            { label: 'Validate', sub: 'in-memory নিয়ম, ১ লাখ/s', kind: 'service' },
            { label: 'Reserve', sub: 'Redis Lua: quota + per-user', kind: 'cache' },
            { label: 'Order placed', sub: 'reservation + order_id', kind: 'db' },
            { label: 'Payment', sub: 'সফল বা ব্যর্থ', kind: 'service' },
            { label: 'Confirm / Release', sub: 'ইভেন্ট বা TTL-এ', kind: 'worker' },
          ],
          caption: 'কুপনের জীবনচক্র — যাচাই সস্তা ও অসীম, খরচ সীমিত ও atomic',
        },

        { t: 'h', text: 'সমস্যা ৪: Real-time Fraud Detection Pipeline' },
        {
          t: 'p',
          text: 'একটা মোবাইল ওয়ালেট বা পেমেন্ট প্ল্যাটফর্মের জন্য fraud detection ডিজাইন করুন। প্রতিটি লেনদেন (send money, cash-out, মার্চেন্ট পেমেন্ট) হওয়ার **আগে** ঝুঁকি মূল্যায়ন করে সিদ্ধান্ত দিতে হবে — অনুমতি, অতিরিক্ত যাচাই (OTP/PIN আবার), আটকানো, বা মানুষের পর্যালোচনায় পাঠানো। সাধারণ প্রতারণা: SIM swap করে account দখল, “ভুল করে টাকা পাঠিয়েছি, ফেরত দিন” প্রতারণা, mule account দিয়ে টাকা ঘোরানো।',
        },
        {
          t: 'list',
          items: [
            'লেনদেনের পথে fraud check-এর জন্য কত ms বাজেট?',
            'কোন feature লাগবে — শুধু বর্তমান লেনদেন, নাকি গত ১ ঘণ্টা/২৪ ঘণ্টার আচরণ?',
            'Rule না ML — নাকি দুটোই? নতুন প্রতারণার ধরন এলে কত দ্রুত নিয়ম যোগ করা যায়?',
            'ভুল করে ভালো গ্রাহককে আটকালে (false positive) খরচ কত?',
            'Fraud সার্ভিস নিজে ধীর বা বন্ধ হলে লেনদেন চলবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'বেশিরভাগ শক্তিশালী সংকেত হলো **velocity ও আচরণগত feature**: গত ১ ঘণ্টায় এই ইউজার কতবার পাঠিয়েছে, এই প্রাপক গত ১০ মিনিটে কতজন নতুন প্রেরকের থেকে টাকা পেয়েছে, এই ডিভাইস নতুন কিনা, SIM সম্প্রতি বদলেছে কিনা। লেনদেনের সময় এগুলো হিসাব করার সময় নেই — **stream processing** দিয়ে আগে থেকে হিসাব করে একটা online **feature store**-এ রাখুন।' },
            { q: 'হিন্ট ২', a: 'দুটো পথ: **sync scoring** (লেনদেনের পথে, < ৫০ ms, rule + হালকা ML) আর **async analysis** (লেনদেনের পরে, ভারী graph analysis, mule নেটওয়ার্ক খোঁজা, case তৈরি)। আর fraud সার্ভিস timeout হলে কী করবেন সেটা ঝুঁকি অনুযায়ী: ছোট পরিমাণে fail-open, বড় পরিমাণে fail-closed বা step-up।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** প্রতিটি লেনদেনের আগে risk score ও সিদ্ধান্ত (allow / challenge / block / review); rule engine (analyst নিজে নিয়ম যোগ করতে পারে, মিনিটে চালু); ML মডেল; case management; feedback (নিশ্চিত fraud লেবেল) থেকে মডেল উন্নয়ন; সব সিদ্ধান্তের ব্যাখ্যা ও audit। NFR: sync সিদ্ধান্ত p99 < ৫০ ms; সার্ভিস বন্ধ হলেও লেনদেন ব্যবস্থা পুরোপুরি থামবে না।\n\n**Estimation (ধরা যাক):** দিনে ১ কোটি লেনদেন → গড় ~১১৫/s, peak **~২,০০০/s**। প্রতি scoring-এ ~৮০টা feature, ৪–৫টা entity (প্রেরক, প্রাপক, ডিভাইস, এজেন্ট, IP) — প্রতি entity একটা hash হিসেবে রাখলে ৫টা read → ২,০০০ × ৫ = **১০,০০০ read/s** feature store-এ, pipeline করে এক round-trip। Stream: ইভেন্ট (লেনদেন, login, SIM পরিবর্তন, ডিভাইস) ~৫,০০০/s। লেবেল: fraud হার ধরা যাক ০.০৫% → দিনে ~৫,০০০ fraud — খুব অসম ডেটা।\n\n**API:** `POST /risk/score` `{txn_id, type, sender, receiver, amount, device_id, ip, channel}` → `{decision, score, reasons[], rule_hits[]}` · `POST /risk/feedback` `{txn_id, label, source}` · analyst: `POST /rules` (DSL), `GET /cases?status=open`।\n\n**Data model:** online feature store (Redis): `feat:user:{id}` → `{txn_count_1h, amount_sum_24h, distinct_receivers_24h, last_sim_change_ts, account_age_days, ...}`; `feat:receiver:{id}` → `{new_senders_10m, inbound_sum_1h, ...}`; offline feature (warehouse) ট্রেনিং-এর জন্য — **একই definition** থেকে দুটোই, যাতে training-serving skew না হয়। `decisions(txn_id, score, decision, model_version, rule_hits, features_snapshot, ts)` — append-only, audit ও ট্রেনিং-এর জন্য। `cases(...)`।\n\n**Architecture:** লেনদেন সার্ভিস → **Risk Scoring Service** (feature store থেকে পড়া + অনুরোধের feature → rule engine + ML মডেল → সিদ্ধান্ত) → উত্তর। সমান্তরালে সব ইভেন্ট Kafka-তে → **Stream processor** (Flink-এর মতো, sliding window aggregation) → feature store আপডেট। Async: graph analysis (প্রাপক-প্রেরক নেটওয়ার্ক, mule cluster), case management, লেবেল → ট্রেনিং pipeline → model registry → shadow mode → production।\n\n**Deep dive:** (১) **Velocity feature:** প্রতি ইউজারের sliding window কাউন্ট — stream processor-এ windowed state; অথবা Redis-এ প্রতি মিনিটের bucket (`INCR user:42:txn:202612261205`, TTL ২৫ ঘণ্টা) যোগ করে। লেনদেনের নিজের feature সাথে সাথে যোগ করতে scoring সার্ভিস “বর্তমান লেনদেন সহ” হিসাব করে, কারণ stream কয়েক সেকেন্ড পিছিয়ে। (২) **Rule + ML:** নিয়ম স্পষ্ট ও তাৎক্ষণিক (যেমন “SIM ২৪ ঘণ্টার মধ্যে বদলেছে AND নতুন ডিভাইস AND পরিমাণ > ১০,০০০ → block”); ML (gradient boosted trees সাধারণ) সূক্ষ্ম pattern ধরে; চূড়ান্ত সিদ্ধান্ত দুটোর সমন্বয়। (৩) **Threshold:** score-এর কোন বিন্দুতে block আর কোথায় challenge — ব্যবসায়িক খরচ দিয়ে ঠিক (fraud-এ হারানো টাকা বনাম ভালো গ্রাহক হারানো ও কল সেন্টারের খরচ)। (৪) **Mule account ধরা:** graph-এ অনেক অপরিচিত প্রেরক থেকে টাকা এসে দ্রুত cash-out — async-এ চিহ্নিত করে প্রাপককে watchlist-এ, পরের লেনদেনে sync পথে কাজে লাগে। (৫) **নতুন মডেল:** প্রথমে shadow mode (score হিসাব হয় কিন্তু সিদ্ধান্তে ব্যবহার হয় না), তুলনা, তারপর ধীরে ধীরে ট্রাফিক।\n\n**Trade-off:** কঠোর threshold = কম fraud, বেশি false positive (ভালো গ্রাহকের ভোগান্তি); শিথিল = উল্টো। Sync পথে বেশি feature = ভালো নির্ভুলতা কিন্তু latency বেশি। Rule ব্যাখ্যাযোগ্য ও দ্রুত বদলায় কিন্তু প্রতারকরা শিখে ফেলে; ML অভিযোজিত কিন্তু ব্যাখ্যা কঠিন ও drift হয়।\n\n**Failure handling:** (১) Scoring timeout (৫০ ms পার) → **ঝুঁকি-ভিত্তিক fallback**: ছোট পরিমাণ ও পরিচিত প্রাপক → allow (fail-open); বড় পরিমাণ বা নতুন প্রাপক → challenge বা সাময়িক hold (fail-closed)। (২) Feature store-এ ডেটা পুরনো (stream lag) → lag মনিটর, বেশি হলে velocity নিয়মের বদলে রক্ষণশীল fallback নিয়ম। (৩) মডেল drift (প্রতারণার ধরন বদলেছে) → score বিতরণ ও precision দৈনিক মনিটর, alert। (৪) খারাপ নিয়ম deploy (হঠাৎ ২০% লেনদেন block) → নিয়মেও canary/shadow, block হারে স্বয়ংক্রিয় alert ও kill switch। (৫) লেবেল দেরিতে আসে (অভিযোগ কয়েক দিন পরে) → ট্রেনিং-এ সেই দেরি বিবেচনা।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Wallet অ্যাপ / এজেন্ট / মার্চেন্ট', kind: 'client' }],
            [{ label: 'Transaction Service', sub: 'লেনদেনের পথে', kind: 'service' }],
            [{ label: 'Risk Scoring', sub: 'rule + ML, < ৫০ ms', kind: 'service' }, { label: 'Online Feature Store', sub: 'Redis', kind: 'cache' }],
            [{ label: 'Kafka', sub: 'txn, login, SIM, device ইভেন্ট', kind: 'queue' }, { label: 'Stream Processor', sub: 'sliding window feature', kind: 'worker' }],
            [{ label: 'Graph analysis + Case management', sub: 'async', kind: 'worker' }, { label: 'Warehouse + Training', sub: 'model registry', kind: 'storage' }],
          ],
          caption: 'Sync পথ ছোট ও দ্রুত (score), ভারী কাজ async — দুটো একই feature definition ভাগ করে',
        },

        { t: 'h', text: 'Example-data: threshold বাছাইয়ের আসল খরচ' },
        {
          t: 'scenario',
          title: 'দিনে ১ কোটি লেনদেনে কোন threshold?',
          intro: 'ধরা যাক fraud হার ০.০৫% — দিনে ৫,০০০টা প্রতারণামূলক লেনদেন, গড় ক্ষতি ৮,০০০ টাকা। মডেলের তিনটা threshold বিবেচনায়। একটা ভালো লেনদেন ভুলভাবে আটকালে গড় খরচ (কল সেন্টার, গ্রাহক হারানো) ধরা যাক ১৫০ টাকা।',
          data: {
            head: ['Threshold', 'ধরা পড়া fraud (recall)', 'বাঁচানো টাকা/দিন', 'ভুলভাবে আটকানো ভালো লেনদেন', 'False positive খরচ/দিন', 'নিট লাভ/দিন'],
            rows: [
              ['শিথিল (০.৯)', '৫০% = ২,৫০০', '২ কোটি', '০.০২% = ~২,০০০', '৩ লাখ', '~১.৯৭ কোটি'],
              ['মাঝারি (০.৭)', '৭৫% = ৩,৭৫০', '৩ কোটি', '০.২% = ~২০,০০০', '৩০ লাখ', '~২.৭ কোটি'],
              ['কঠোর (০.৫)', '৯০% = ৪,৫০০', '৩.৬ কোটি', '২% = ~২ লাখ', '৩ কোটি', '~০.৬ কোটি'],
            ],
            caption: 'সংখ্যাগুলো আমাদের ধরে নেওয়া উদাহরণ; ভালো লেনদেন ~৯৯,৯৫,০০০',
          },
          steps: [
            'Fraud খুব বিরল (০.০৫%), তাই খুব ছোট false positive হারও বিশাল সংখ্যক ভালো গ্রাহককে আঘাত করে — ২% মানে দিনে ২ লাখ মানুষ।',
            'কঠোর threshold বেশি fraud ধরে, কিন্তু false positive খরচ লাভের প্রায় সবটা খেয়ে ফেলে।',
            'মাঝারি threshold-এ নিট লাভ সর্বোচ্চ — আর সরাসরি block-এর বদলে “challenge” (আবার PIN/OTP) দিলে false positive-এর খরচ আরো কমে।',
            'তাই বাস্তবে একাধিক স্তর: খুব উঁচু score → block, মাঝারি → challenge, নিচু → allow।',
          ],
          result: 'Fraud ডিজাইন শুধু মডেলের নির্ভুলতা নয় — ব্যবসায়িক খরচের হিসাব। ইন্টারভিউতে precision/recall-কে টাকায় অনুবাদ করতে পারলে সেটা শক্তিশালী senior সংকেত।',
        },

        {
          t: 'when',
          title: 'কখন append-only journal / event sourcing বেছে নেবেন',
          use: [
            { s: 'Matching engine বা যেকোনো deterministic state machine যার পুরো অবস্থা ইনপুট থেকে পুনর্গঠন করা যায়', why: 'শুধু ইনপুট log টেকসই করলেই চলে — hot standby একই log replay করে, crash recovery ও debugging (ঠিক সেই মুহূর্ত পুনরায় চালানো) সহজ।' },
            { s: 'আর্থিক ledger, যেখানে নিয়ন্ত্রক যেকোনো সময়ের ইতিহাস চায়', why: 'কখনো update/delete না হওয়ায় audit trail স্বয়ংক্রিয়; ভুল ঠিক হয় উল্টো entry দিয়ে, ইতিহাস অক্ষত।' },
            { s: 'একই ঘটনা থেকে অনেক read model লাগে (statement, analytics, fraud feature)', why: 'Log থেকে প্রতিটি consumer নিজের মতো projection বানায়; নতুন read model পরে যোগ করে পুরো ইতিহাস replay করা যায়।' },
            { s: '“কেন এই অবস্থা হলো” প্রশ্নের উত্তর জরুরি (বিরোধ নিষ্পত্তি)', why: 'প্রতিটি পরিবর্তনের কারণসহ রেকর্ড থাকে।' },
          ],
          avoid: [
            { s: 'সাধারণ CRUD — প্রোফাইল, সেটিংস, CMS', why: 'Event sourcing-এর জটিলতা (projection, schema বিবর্তন, replay) কোনো সুবিধা ছাড়াই বোঝা।' },
            { s: 'টিম প্রথমবার, আর ডেডলাইন কাছে', why: 'Event schema ভুল হলে পরে বদলানো কঠিন — পুরনো ইভেন্ট চিরকাল থাকে; upcasting লাগে।' },
            { s: 'ব্যক্তিগত ডেটা মুছে ফেলার আইনি অধিকার প্রযোজ্য', why: 'Immutable log থেকে মোছা কঠিন — crypto-shredding-এর মতো কৌশল লাগে।' },
            { s: 'ইভেন্ট অনেক বেশি আর বর্তমান অবস্থাই একমাত্র প্রশ্ন (যেমন সেন্সরের সর্বশেষ মান)', why: 'Snapshot ছাড়া replay ধীর; সাধারণ upsert যথেষ্ট।' },
          ],
        },
        {
          t: 'decide',
          title: 'Ledger-এর store',
          situation: 'একটা নতুন MFS কোম্পানি ledger বানাচ্ছে: প্রথম বছরে দিনে ১০ লাখ লেনদেন, ৩ বছরে ৫০ লাখ আশা। নিয়ন্ত্রক ৭ বছরের ইতিহাস চায়, আর প্রতিটি লেনদেন বহু-পক্ষ (গ্রাহক, মার্চেন্ট, ফি)। টিমের প্রস্তাব চারটি। কোনটা?',
          options: [
            { label: 'Cassandra — scale-এর জন্য, ব্যালান্স counter column-এ', ok: false, why: 'Cassandra counter idempotent নয় (retry-তে দুবার যোগ হতে পারে) আর বহু-পক্ষ posting-এ atomic transaction নেই — টাকার হিসাব না মেলার ঝুঁকি।' },
            { label: 'PostgreSQL — double-entry (entries + postings), ACID transaction, account_id দিয়ে পরে shard; পুরনো posting আলাদা archive টেবিল/storage-এ', ok: true, why: '৫০ লাখ/দিন ≈ ৬০ TPS গড় — PostgreSQL-এর জন্য সহজ। ACID বহু-পক্ষ entry-কে atomic রাখে; বৃদ্ধি হলে shard; ৭ বছরের ডেটা partitioning ও archive দিয়ে।' },
            { label: 'MongoDB — প্রতিটি ইউজারের document-এ ব্যালান্স ও লেনদেনের array', ok: false, why: 'Array সীমাহীন বাড়ে (document সীমা), আর দুই ইউজারের document একসাথে আপডেটে transaction জটিল ও ধীর; audit কাঠামো দুর্বল।' },
            { label: 'Redis — দ্রুততম, AOF persistence চালু', ok: false, why: 'Async replication-এ failover-এ শেষ লেনদেন হারাতে পারে; ৭ বছরের ইতিহাস মেমরিতে রাখা অযৌক্তিক ও ব্যয়বহুল।' },
          ],
        },
        {
          t: 'decide',
          title: 'Fraud সার্ভিস ধীর হলে',
          situation: 'ঈদের আগের রাতে Risk Scoring-এর p99 latency ৫০ ms থেকে ৪০০ ms-এ উঠেছে (feature store-এ সমস্যা), লেনদেন timeout হচ্ছে। সেকেন্ডে ১,৮০০ লেনদেন, ৮৫% লেনদেন ১,০০০ টাকার নিচে। আপনি on-call। কী করবেন?',
          options: [
            { label: 'Fraud check পুরো বন্ধ করে সব লেনদেন allow', ok: false, why: 'প্রতারকরা ঠিক এমন সময়ের অপেক্ষায় থাকে; বড় অঙ্কের লেনদেন বিনা যাচাইয়ে যাওয়া বড় ঝুঁকি।' },
            { label: 'সব লেনদেন block যতক্ষণ fraud সার্ভিস ঠিক না হয়', ok: false, why: 'ঈদের আগে লাখো গ্রাহক টাকা পাঠাতে পারবে না — ব্যবসা ও সুনামের বিশাল ক্ষতি, অথচ ৮৫% লেনদেন কম ঝুঁকির।' },
            { label: 'ঝুঁকি-ভিত্তিক fallback: ছোট পরিমাণ ও পরিচিত প্রাপকে শুধু local নিয়মে allow; বড় পরিমাণ বা নতুন প্রাপকে step-up যাচাই বা সাময়িক hold; scoring-এর timeout ৬০ ms', ok: true, why: 'বেশিরভাগ গ্রাহকের সেবা চলে, আর ঝুঁকিপূর্ণ অংশে নিয়ন্ত্রণ থাকে। Timeout ছোট রাখায় লেনদেন পথ আটকে থাকে না।' },
            { label: 'Timeout বাড়িয়ে ২ সেকেন্ড করব', ok: false, why: 'লেনদেন সার্ভিসের thread/connection আটকে থাকবে, cascading failure-এ পুরো লেনদেন ব্যবস্থা ধীর হবে।' },
          ],
        },
      ],
      deep: [
        { t: 'h', text: 'ইন্টারভিউয়ারের follow-up প্রশ্ন ও মডেল উত্তর' },
        { t: 'h3', text: 'Stock Exchange — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Matching engine-কে multi-threaded করলে কি দ্রুত হবে না?', a: 'একটা symbol-এর order book-এ সব অপারেশন একে অপরের উপর নির্ভরশীল (প্রতিটি order book-এর অবস্থা বদলায়) — তাই parallel করলে lock লাগবে, আর lock contention, cache line bouncing ও অনির্ধারিত ক্রম latency ও ন্যায্যতা দুটোই নষ্ট করে। Parallelism আসে symbol-গুলোকে আলাদা thread/মেশিনে রেখে। Engine-এর বাইরের কাজ (parsing, validation, market data encoding) আলাদা thread-এ pipeline হিসেবে — LMAX-এর ধারণা।' },
            { q: 'Market data-তে UDP multicast-এ প্যাকেট হারালে?', a: 'প্রতিটি বার্তায় sequence নম্বর থাকে; ক্লায়েন্ট gap দেখলে (১০১-এর পর ১০৩) একটা আলাদা retransmission সার্ভিস থেকে হারানো বার্তা TCP-তে চায়, বা অনেক পিছিয়ে গেলে snapshot নিয়ে আবার incremental-এ যোগ দেয়। প্রায়ই দুটো আলাদা network পথে একই feed (A ও B line) পাঠানো হয়, ক্লায়েন্ট দুটো মিলিয়ে নেয় (arbitration)।' },
            { q: 'Journal standby-র মেমরিতে replicate হলেই ack — দুটো মেশিন একসাথে মরলে?', a: 'শেষ কয়েক ms-এর order হারাতে পারে, যদিও ack দেওয়া হয়েছে। ঝুঁকি কমাতে primary ও standby আলাদা rack ও power-এ, journal disk-এ খুব ছোট batch-এ লেখা, আর তৃতীয় একটা কপি। চরম ঘটনায় exchange ট্রেডিং halt করে broker-দের সাথে order অবস্থা মিলিয়ে নেয় — এটা নিয়মে নথিভুক্ত পদ্ধতি। এটা latency বনাম durability-র সচেতন trade-off।' },
            { q: 'Pre-trade risk check engine-এর ভেতরে না বাইরে?', a: 'সাধারণত বাইরে, gateway-র কাছে — broker-এর মোট exposure সীমা, order-এর আকার ও দামের যৌক্তিক সীমা। Engine-এর ভেতরে রাখলে প্রতিটি order-এ বাড়তি কাজ এবং engine জটিল হয়। তবে risk check-এর অবস্থা (কতটা exposure ব্যবহৃত) ট্রেড হলে আপডেট করতে হয় — তাই execution report থেকে risk সার্ভিসে feedback loop।' },
          ],
        },
        { t: 'h3', text: 'Wallet Ledger — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Balance কলাম আর posting-এর যোগফল কখনো অমিল হলে কোনটা সত্য?', a: 'Posting (journal) সত্য — balance কলাম তার থেকে উদ্ভূত একটা cache। অমিল মানে বাগ বা দূষণ; reconciliation job অমিল ধরে alert দেয়, অ্যাকাউন্ট তদন্তের জন্য চিহ্নিত হয়, আর সংশোধন হয় নিয়ন্ত্রিত প্রক্রিয়ায় (অনুমোদনসহ সমন্বয় entry)। কখনো স্বয়ংক্রিয়ভাবে balance কলাম overwrite করা নয়, কারণ কারণটা না জেনে ঠিক করলে বাগ লুকিয়ে যায়।' },
            { q: 'পাঁচ বছর পর একটা অ্যাকাউন্টের ২০ লাখ posting — statement বা ব্যালান্স যাচাই ধীর। কী করবেন?', a: 'Posting টেবিল সময় অনুযায়ী partition (মাসিক), পুরনো partition সস্তা storage-এ। প্রতি মাস শেষে প্রতিটি অ্যাকাউন্টের **closing balance snapshot** — যাচাই = শেষ snapshot + তার পরের posting। Statement-এর জন্য আলাদা read model (Kafka থেকে) যেটা pagination-বান্ধব index রাখে।' },
            { q: 'Multi-currency বা পয়েন্ট (loyalty) যোগ করলে ledger কী বদলাবে?', a: 'প্রতিটি অ্যাকাউন্ট একটা currency-তে; একটা entry-র posting-গুলোর যোগফল **প্রতি currency-তে আলাদাভাবে** শূন্য হতে হবে। রূপান্তর (টাকা → ডলার) মানে দুটো currency-র মাঝে একটা FX অ্যাকাউন্ট — টাকা দিকে FX অ্যাকাউন্টে credit, ডলার দিকে debit, rate entry-র metadata-তে। Loyalty পয়েন্টও একটা “currency” হিসেবে একই কাঠামোয়।' },
            { q: 'Idempotency key কতদিন রাখবেন?', a: 'Client-এর retry যতদিন হতে পারে তার চেয়ে বেশি — সাধারণত কয়েক দিন থেকে কয়েক সপ্তাহ। Ledger-এ entry টেবিলের UNIQUE constraint হিসেবে স্থায়ীভাবেও রাখা যায় (entry নিজেই রেকর্ড)। গুরুত্বপূর্ণ: একই key কিন্তু ভিন্ন payload এলে (amount আলাদা) সেটা error — আগের ফলাফল ফেরত দেওয়া নয়, কারণ এটা client-এর বাগ।' },
          ],
        },
        { t: 'h3', text: 'Coupon সিস্টেম — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Redis-এ quota শেষ, কিন্তু অনেক reservation পেমেন্ট না হয়ে মেয়াদ শেষ হবে — ইউজার “sold out” দেখে চলে গেল, পরে কুপন খালি হলো। কী করবেন?', a: 'এটা প্রত্যাশিত — reserve ব্যবস্থার মূল্য। উন্নতি: (১) UI-তে “সব কুপন দাবি হয়ে গেছে, কিছু ফেরত আসতে পারে” এবং waitlist — release হলে waitlist-এর পরের জনকে notification; (২) reservation TTL ছোট (যেমন ৫ মিনিট); (৩) ঐতিহাসিক পেমেন্ট ব্যর্থতার হার দেখে সামান্য overbook (যেমন ৩% বেশি reserve) — কিন্তু তখন confirm পর্যায়ে কঠোর চেক লাগবে যাতে আসল বাজেট না ছাড়ায়।' },
            { q: 'Promotion rule engine কীভাবে ডিজাইন করবেন যাতে marketing টিম কোড ছাড়াই নতুন ধরনের campaign বানাতে পারে?', a: 'নিয়মগুলো ডেটা হিসেবে: শর্ত (predicate) — `cart.total >= 2000 AND payment.method = bkash AND user.orders_count = 0` — একটা সীমিত DSL বা JSON tree; কাজ (action) — নির্দিষ্ট ধরনের ছাড় টেমপ্লেট। Engine এগুলো compile করে প্রতিটি নোডের মেমরিতে রাখে। Admin UI-তে preview (“এই cart-এ কত ছাড় হবে”) আর সর্বোচ্চ ছাড়ের guardrail। সম্পূর্ণ স্বাধীন স্ক্রিপ্টিং দেওয়া বিপজ্জনক — সীমিত, যাচাইযোগ্য ভাষা ভালো।' },
            { q: 'একই কুপন দুটো ডিভাইস থেকে একসাথে দুটো অর্ডারে লাগানো হলো — কী হবে?', a: 'Reserve Lua script-এ `SISMEMBER users uid` আর `SADD` একই atomic ধাপে, তাই দ্বিতীয়টা ALREADY পায়। DB-তে UNIQUE(campaign_id, user_id) দ্বিতীয় স্তর। প্রথম অর্ডার পেমেন্ট ব্যর্থ হলে release, তখন দ্বিতীয় অর্ডারে আবার চেষ্টা করা যায়।' },
          ],
        },
        { t: 'h3', text: 'Fraud Detection — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Training-serving skew কী, আর কীভাবে এড়াবেন?', a: 'মডেল ট্রেনিং-এ যে feature মান দেখেছে আর production-এ যে মান পায় তা ভিন্নভাবে হিসাব হলে (যেমন ট্রেনিং-এ batch SQL-এ “গত ২৪ ঘণ্টা” আর online-এ stream-এ একটু ভিন্ন সংজ্ঞা) মডেল production-এ খারাপ করে। সমাধান: feature একবার সংজ্ঞায়িত করে (feature store) দুই জায়গায় একই কোড/লজিক থেকে হিসাব; আর production-এ scoring-এর সময়ের feature মান লগ করে সেটা দিয়েই পরের ট্রেনিং (point-in-time correct)।' },
            { q: 'Fraud লেবেল কোথা থেকে আসে, আর সমস্যা কী?', a: 'গ্রাহকের অভিযোগ, chargeback, analyst-এর case রায়, আইনশৃঙ্খলা বাহিনীর তথ্য। সমস্যা: দেরিতে আসে (দিন বা সপ্তাহ), অসম্পূর্ণ (অনেক fraud কখনো রিপোর্ট হয় না), আর পক্ষপাতদুষ্ট — যে লেনদেন আমরা block করেছি তার ফল কখনো জানা যায় না (selection bias)। তাই একটা ছোট অংশে র‍্যান্ডমভাবে কম কঠোর নীতি (exploration) রেখে নিরপেক্ষ ডেটা সংগ্রহ করা হয়, সতর্কভাবে।' },
            { q: 'প্রতারক টাকা ১০টা mule account ঘুরিয়ে cash-out করছে — একটা একটা লেনদেন আলাদা দেখলে স্বাভাবিক। কীভাবে ধরবেন?', a: 'Graph feature: প্রাপকের “fan-in” (কতজন অপরিচিত প্রেরক), টাকা আসার পর কত দ্রুত বের হয়ে যায় (dwell time), একই ডিভাইস/NID/এজেন্টে যুক্ত account-এর cluster। Async graph job (connected components, community detection) সন্দেহজনক cluster চিহ্নিত করে তাদের account-এ risk flag বসায় — পরের লেনদেনে sync পথে এই flag একটা feature। Real-time-এ পুরো graph হিসাব নয়, পূর্বহিসাবকৃত flag ব্যবহার।' },
          ],
        },
        {
          t: 'incident',
          company: 'Knight Capital',
          year: '২০১২',
          title: 'একটা ভুল deploy, ৪৫ মিনিটে প্রায় ৪৪০ মিলিয়ন ডলার ক্ষতি',
          what: '১ আগস্ট ২০১২-তে মার্কিন শেয়ারবাজার খোলার পর Knight Capital-এর স্বয়ংক্রিয় ট্রেডিং সিস্টেম প্রায় ৪৫ মিনিট ধরে অনিচ্ছাকৃত বিশাল পরিমাণ order পাঠায়। প্রকাশ্য প্রতিবেদন অনুযায়ী ক্ষতি প্রায় ৪৪০ মিলিয়ন ডলার, এবং কোম্পানিটি কার্যত টিকে থাকার সংকটে পড়ে।',
          why: 'নিয়ন্ত্রক সংস্থার (SEC) প্রকাশিত বিবরণ অনুযায়ী নতুন কোড আটটা সার্ভারের মধ্যে একটাতে deploy হয়নি; নতুন ফিচারের জন্য পুরনো একটা flag পুনর্ব্যবহার করা হয়েছিল, যা ওই সার্ভারে বহু বছর আগের অব্যবহৃত পুরনো লজিক চালু করে দেয়। দ্রুত থামানোর কার্যকর kill switch ও স্বয়ংক্রিয় সীমা ছিল না।',
          lessons: [
            'Deploy স্বয়ংক্রিয় ও যাচাইযোগ্য হতে হবে — প্রতিটি সার্ভারে কোন version চলছে তা নিশ্চিত করা (লেভেল ৬-এর deployment কৌশল)',
            'পুরনো feature flag পুনর্ব্যবহার নয়; মৃত কোড মুছে ফেলুন',
            'ট্রেডিং ও টাকার সিস্টেমে হার্ড সীমা (position, order হার) আর এক বাটনের kill switch আবশ্যক',
            'অস্বাভাবিক আচরণে স্বয়ংক্রিয় alert ও থামানো — মানুষের প্রতিক্রিয়ার অপেক্ষা ব্যয়বহুল',
          ],
        },
        {
          t: 'solved',
          company: 'LMAX Exchange',
          year: '২০১১ (প্রকাশ্য লেখা)',
          title: 'এক thread-এ সেকেন্ডে লাখো order',
          problem: 'একটা retail trading প্ল্যাটফর্মকে খুব কম latency-তে বিপুল সংখ্যক order প্রসেস করতে হতো; প্রচলিত concurrent, DB-কেন্দ্রিক ডিজাইন lock ও I/O-তে আটকে যাচ্ছিল।',
          impact: 'Latency ও throughput-এর সীমা সরাসরি ব্যবসার প্রতিযোগিতা-ক্ষমতা নির্ধারণ করে।',
          solution: 'Martin Fowler-এর প্রকাশিত “The LMAX Architecture” লেখা অনুযায়ী: পুরো business logic একটা thread-এ, সব অবস্থা মেমরিতে, ইনপুট ইভেন্টগুলো journal-এ লিখে event sourcing; thread-গুলোর মধ্যে ডেটা আদান-প্রদানে lock-মুক্ত ring buffer (Disruptor, পরে ওপেন সোর্স)।',
          result: 'প্রকাশিত দাবি অনুযায়ী এক thread-এ সেকেন্ডে কয়েক মিলিয়ন order; Disruptor লাইব্রেরি পরে অনেক low-latency সিস্টেমে ব্যবহৃত হয়েছে।',
          concepts: ['single-threaded engine', 'event sourcing', 'in-memory state', 'Disruptor'],
        },
        { t: 'h', text: 'স্কোরিং রুব্রিক' },
        {
          t: 'table',
          head: ['দিক', 'দুর্বল', 'ভালো', 'চমৎকার'],
          rows: [
            ['টাকার মৌলিক নিয়ম', 'Float, update করা balance, idempotency নেই', 'Integer পয়সা, double-entry, idempotency key', 'Reversal entry, suspense অ্যাকাউন্ট, প্রতি currency-তে যোগফল শূন্য'],
            ['Concurrency ও ক্রম', 'Race condition উপেক্ষা', 'Atomic counter, conditional update, lock ক্রম', 'Determinism-কে ডিজাইনের কেন্দ্রে (sequencer), কেন single thread তা ব্যাখ্যা'],
            ['Estimation', 'সংখ্যা নেই', 'TPS ও storage হিসাব', 'Hot account/hot symbol শনাক্ত ও আলাদা সমাধান'],
            ['Failure ও reconciliation', 'Happy path', 'Retry, saga, hold expiry', 'অভ্যন্তরীণ ও বাহ্যিক reconciliation, kill switch, ঝুঁকি-ভিত্তিক fallback'],
            ['ব্যবসায়িক বোঝাপড়া', 'শুধু প্রযুক্তি', 'False positive-এর খরচ উল্লেখ', 'Precision/recall-কে টাকায় অনুবাদ, finance/নিয়ন্ত্রকের প্রয়োজন সামনে আনা'],
            ['নিরাপত্তা ও অপব্যবহার', 'উল্লেখ নেই', 'Rate limit, per-user limit', 'Multi-account abuse, ভুল কনফিগের guardrail, দুই-জনের অনুমোদন'],
          ],
          caption: 'Fintech ইন্টারভিউতে “টাকার মৌলিক নিয়ম” সারিতে দুর্বলতা প্রায় সবসময় নেতিবাচক সিদ্ধান্তে যায়',
        },
        {
          t: 'note',
          kind: 'info',
          title: 'সংযোগ',
          text: 'Idempotency (লেভেল ৪), distributed transaction ও saga, outbox (লেভেল ৫), deployment কৌশল (লেভেল ৬), batch ও stream processing (লেভেল ৭), আর সেট ১-এর wallet ও flash sale সমস্যা — এই সেটের ভিত্তি।',
        },
      ],
      interview: [
        { q: 'Order book-এর জন্য কোন data structure, আর কেন?', a: 'প্রতিটি দিকে (buy/sell) দাম অনুযায়ী সাজানো একটা map (balanced tree বা দামের পরিসর ছোট হলে tick-indexed array), প্রতিটি দামের স্তরে FIFO doubly linked list — সবচেয়ে ভালো দাম O(1)/O(log n), আর একই দামে সময়ের অগ্রাধিকার স্বাভাবিকভাবে। সাথে order_id → list node-এর hash map, যাতে cancel O(1) — বাস্তবে cancel নতুন order-এর চেয়েও বেশি হয়। সব মেমরিতে, এক thread-এ।' },
        { q: 'Ledger-এ double-entry কেন, শুধু একটা balance কলাম কেন নয়?', a: 'শুধু balance কলামে প্রতিটি পরিবর্তন আগের মান মুছে দেয় — কেন বদলাল, কোথা থেকে টাকা এল তার কোনো রেকর্ড থাকে না, ভুল হলে ধরা অসম্ভব। Double-entry-তে প্রতিটি লেনদেন কয়েকটা posting যার যোগফল শূন্য, তাই টাকা তৈরি বা হারানো গাণিতিকভাবে ধরা পড়ে। Append-only হওয়ায় পূর্ণ audit trail, আর balance কলাম শুধু দ্রুত পড়ার cache যা posting থেকে যাচাই করা যায়।' },
        { q: 'Hot account (যেমন বড় মার্চেন্টের বা ফি অ্যাকাউন্ট) সমস্যা কীভাবে সমাধান করবেন?', a: 'সমস্যা: হাজারো লেনদেন একই row-তে lock চায়, তাই সব লাইনে দাঁড়ায়। সমাধান: (১) অ্যাকাউন্টকে N টা sub-account-এ ভাগ, প্রতিটি লেনদেন একটা বেছে নেয়, রিপোর্টে যোগ; (২) credit-only অ্যাকাউন্টে ব্যালান্স চেক লাগে না, তাই credit-গুলো একটা queue-তে জমিয়ে ছোট batch-এ প্রয়োগ; (৩) debit দরকার হলে (মার্চেন্টের settlement) sub-account থেকে নিয়মিত sweep। মূল ধারণা: যেখানে চেক লাগে না সেখানে serialization এড়ানো।' },
        { q: 'Flash-sale কুপনে কেন reserve → confirm → release তিন ধাপ?', a: 'অর্ডার দেওয়ার সময় quota আটকাতে হবে, নইলে পেমেন্টের সময় দেখা যাবে শেষ — কিন্তু পেমেন্ট ব্যর্থ হতে পারে (bKash timeout, ব্যালান্স কম)। তখন কুপন হারানো অন্যায্য ও বাজেটের অপচয়। তাই reserve (quota কমানো, TTL সহ), পেমেন্ট সফলে confirm (স্থায়ী), ব্যর্থ বা মেয়াদ শেষে release (quota ফেরত)। প্রতিটি ধাপ idempotent ও conditional, যাতে ইভেন্ট দুবার এলেও ঠিক থাকে।' },
        { q: 'Fraud scoring-এ velocity feature কীভাবে কম latency-তে পাবেন?', a: 'লেনদেনের সময় DB-তে “গত ১ ঘণ্টার লেনদেন গোনো” query চালালে ধীর। তার বদলে stream processor সব ইভেন্ট দেখে sliding window aggregate আগে থেকে হিসাব করে online feature store-এ রাখে (প্রতি entity একটা hash)। Scoring সার্ভিস এক round-trip-এ কয়েকটা entity-র hash পড়ে, আর বর্তমান লেনদেনটা নিজে যোগ করে (stream কয়েক সেকেন্ড পিছিয়ে থাকতে পারে বলে)। ফলে পুরো scoring ১০–৩০ ms-এ সম্ভব।' },
        { q: 'Exchange-এ crash recovery কীভাবে কাজ করে, আর DB-তে প্রতিটি order লেখা হয় না কেন?', a: 'Engine deterministic: একই ক্রমের ইনপুট দিলে হুবহু একই অবস্থা ও আউটপুট। তাই প্রতিটি অবস্থা পরিবর্তন DB-তে লেখার বদলে শুধু sequencer-এর ইনপুট journal টেকসই করা হয় (standby-তে replicate)। Hot standby একই journal সাথে সাথে replay করে primary-র মতো একই অবস্থায় থাকে; primary মরলে শেষ seq থেকে দায়িত্ব নেয়। DB-তে ট্রেড ও order ইতিহাস async-এ যায় audit ও রিপোর্টের জন্য — latency-র পথে নয়।' },
        { q: 'টাকার সিস্টেমে কখন fail-open আর কখন fail-closed?', a: 'নির্ভর করে কোন ব্যর্থতার খরচ বেশি। বাজেট বা ব্যালান্স রক্ষাকারী উপাদান (coupon quota, ledger-এর ব্যালান্স চেক) — fail-closed, কারণ ভুল করে বেশি দেওয়া ফেরত আনা কঠিন। সহায়ক নিরাপত্তা উপাদান (fraud scoring) — ঝুঁকি-ভিত্তিক: ছোট ও পরিচিত লেনদেনে fail-open (সেবা চালু), বড় বা অস্বাভাবিকে fail-closed বা step-up। মূল কথা হলো সিদ্ধান্ত আগে থেকে নীতি হিসেবে ঠিক করা, incident-এর সময় নয়।' },
      ],
      takeaways: [
        'Matching engine: মেমরিতে order book (দামের tree + FIFO + id map), symbol প্রতি single thread, sequencer + journal দিয়ে determinism ও hot standby',
        'Ledger প্ল্যাটফর্ম: পণ্য journal entry চায়, ledger যাচাই করে — বহু-পক্ষ posting যোগফল শূন্য, hold/capture, suspense অ্যাকাউন্টে cross-shard saga, hot account ভাগ, দুই স্তরের reconciliation',
        'Coupon: validate সস্তা ও in-memory, redeem atomic (Redis Lua) + DB unique constraint; reserve → confirm/release TTL সহ; বাজেট রক্ষায় fail-closed',
        'Fraud: stream-এ আগে থেকে হিসাব করা velocity feature, sync পথে rule + ML < ৫০ ms, ভারী graph কাজ async, threshold টাকার হিসাবে, ঝুঁকি-ভিত্তিক fallback',
        'টাকার সিস্টেমে কখনো float নয়, কখনো update/delete নয়, সবসময় idempotent — আর kill switch',
      ],
      quiz: [
        {
          q: 'Order book-এ একই দামে দুটো buy order — কোনটা আগে মিলবে?',
          options: ['বড় পরিমাণেরটা', 'যেটা আগে এসেছে (time priority)', 'র‍্যান্ডম', 'বড় broker-এর'],
          answer: 1,
          why: 'Price-time priority: আগে ভালো দাম, একই দামে যে আগে এসেছে। তাই প্রতিটি দামের স্তরে FIFO queue।',
        },
        {
          q: 'Matching engine-কে deterministic রাখার সবচেয়ে বড় সুবিধা কী?',
          options: ['কোড ছোট হয়', 'শুধু ইনপুট journal replay করে যেকোনো সময়ের পুরো অবস্থা হুবহু পুনর্গঠন করা যায় (hot standby, recovery, debugging)', 'Network কম লাগে', 'Multi-threading সহজ হয়'],
          answer: 1,
          why: 'একই ক্রমের ইনপুটে একই আউটপুট — তাই অবস্থা নয়, ইনপুট টেকসই করলেই চলে।',
        },
        {
          q: 'গ্রাহক A মার্চেন্ট M-কে ১,০০০ টাকা দিল, ফি ২০ টাকা মার্চেন্টের থেকে কাটা। সঠিক posting কোনটা?',
          options: ['A: −১,০০০, M: +১,০০০', 'A: −১,০০০, M: +৯৮০, fee: +২০', 'A: −১,০২০, M: +১,০০০', 'A: −১,০০০, M: +৯৮০'],
          answer: 1,
          why: 'যোগফল শূন্য হতে হবে: −১,০০০ + ৯৮০ + ২০ = ০। শেষ বিকল্পে ২০ টাকা “হারিয়ে” গেছে।',
        },
        {
          q: 'Ledger-এ একটা ভুল ট্রান্সফার ঠিক করার সঠিক উপায়?',
          options: ['মূল posting delete করা', 'মূল posting-এর amount update করা', 'মূল entry-র রেফারেন্সসহ উল্টো posting-এর নতুন entry', 'Balance কলাম সরাসরি ঠিক করা'],
          answer: 2,
          why: 'আর্থিক রেকর্ড append-only — ইতিহাস অক্ষত রেখে reversal entry, যাতে audit-এ সব দেখা যায়।',
        },
        {
          q: 'Flash-sale কুপনের Redis সার্ভার বন্ধ হলে quota-সীমিত campaign-এর জন্য সবচেয়ে যুক্তিসঙ্গত আচরণ?',
          options: ['সবাইকে ছাড় দেওয়া (fail-open)', 'Campaign-এর reserve বন্ধ, কিন্তু checkout কুপন ছাড়া চালু (fail-closed for coupon)', 'পুরো checkout বন্ধ', 'র‍্যান্ডমভাবে অর্ধেককে ছাড়'],
          answer: 1,
          why: 'বাজেট রক্ষা জরুরি — fail-open হলে ১০,০০০-এর জায়গায় লাখো ছাড় যেতে পারে। কিন্তু মূল কেনাকাটা থামানো অপ্রয়োজনীয়।',
        },
        {
          q: 'Fraud হার ০.০৫%, দিনে ১ কোটি লেনদেন। মডেলের false positive হার ১% হলে দিনে প্রায় কতজন ভালো গ্রাহক ভুলভাবে আটকাবে?',
          options: ['~৫,০০০', '~১০,০০০', '~১ লাখ', '~১০ লাখ'],
          answer: 2,
          why: 'ভালো লেনদেন ~৯৯,৯৫,০০০ × ১% ≈ ১ লাখ — প্রকৃত fraud (৫,০০০)-এর ২০ গুণ। তাই block-এর বদলে challenge স্তর।',
        },
        {
          q: 'Training-serving skew এড়ানোর মূল উপায়?',
          options: ['বেশি ডেটা দিয়ে ট্রেনিং', 'Feature একবার সংজ্ঞায়িত করে online ও offline দুই জায়গায় একই লজিক থেকে হিসাব, আর scoring-এর সময়ের মান লগ করা', 'মডেল প্রতিদিন বদলানো', 'শুধু rule ব্যবহার'],
          answer: 1,
          why: 'ট্রেনিং ও production-এ feature-এর হিসাব ভিন্ন হলে মডেল production-এ ভুল আচরণ করে।',
        },
        {
          q: 'Knight Capital ২০১২ ঘটনার মূল শিক্ষার মধ্যে কোনটা নেই?',
          options: ['স্বয়ংক্রিয় ও যাচাইযোগ্য deploy', 'পুরনো feature flag পুনর্ব্যবহার না করা', 'হার্ড সীমা ও kill switch', 'সব ট্রেডিং ম্যানুয়ালি করা উচিত'],
          answer: 3,
          why: 'শিক্ষা হলো স্বয়ংক্রিয় সিস্টেমে নিরাপত্তা বেড়া ও সঠিক deploy প্রক্রিয়া — স্বয়ংক্রিয়তা বাদ দেওয়া নয়।',
        },
      ],
    },
    {
      id: 'practice-problems-7',
      after: 'practice-problems-3',
      title: 'প্র্যাকটিস সেট ৭: Collaborative Whiteboard, Email Service, Time-series Monitoring, CI/CD',
      summary: 'একসাথে আঁকা বোর্ডে conflict মেলানো, Gmail-এর মতো ইমেইলের inbound/outbound পথ, Prometheus-ধাঁচের TSDB-র ভেতরটা আর হাজার ইঞ্জিনিয়ারের CI/CD',
      minutes: 60,
      tags: ['practice', 'interview', 'collaboration', 'observability', 'devtools'],
      stage: 'advanced',
      blocks: [
        { t: 'h', text: 'এই সেটে কী অনুশীলন হবে' },
        {
          t: 'p',
          text: 'এই চারটি সমস্যা ইঞ্জিনিয়ারদের নিজেদের ব্যবহারের টুল — আর প্রতিটির একটা অদ্ভুত কঠিন দিক আছে। Whiteboard-এ **একই জিনিস একসাথে বদলানো** (conflict resolution), ইমেইলে **৫০ বছরের পুরনো protocol আর spam-এর সাথে বাস করা**, monitoring-এ **কোটি কোটি ছোট সংখ্যা সস্তায় রাখা** (compression ও cardinality), আর CI/CD-তে **অবিশ্বস্ত কোড চালানো ও নিরাপদে production-এ পাঠানো**।\n\nসেট ৩-এ একটা সাধারণ metrics pipeline ছিল; এখানে সেটার storage engine-এর ভেতরে ঢুকব।',
        },
        {
          t: 'note',
          kind: 'tip',
          title: 'Stateful real-time সমস্যার একটা কৌশল',
          text: 'যখনই অনেক ক্লায়েন্ট একই “জিনিস” (একটা বোর্ড, একটা ডকুমেন্ট, একটা গেম রুম) একসাথে বদলায়, প্রথমে ভাবুন: প্রতিটি জিনিসের জন্য **একটা মালিক সার্ভার** রাখলে কি চলে? তাহলে ক্রম নির্ধারণ সহজ, lock লাগে না, আর scale হয় জিনিসের সংখ্যা দিয়ে — একটা জিনিসের ভেতরের লোড সাধারণত ছোট।',
        },

        { t: 'h', text: 'সমস্যা ১: Collaborative Whiteboard (Miro / Excalidraw-এর মতো)' },
        {
          t: 'p',
          text: 'একটা অনলাইন whiteboard ডিজাইন করুন যেখানে একটা বোর্ডে অনেকে একসাথে আকৃতি আঁকে, সরায়, রং বদলায়, sticky note-এ লেখে, আর সবার কার্সর লাইভ দেখা যায়। ইন্টারনেট সাময়িক কেটে গেলেও কাজ চালিয়ে যাওয়া যাবে, ফিরলে মিলে যাবে। Undo কাজ করবে, আর বোর্ডের ইতিহাস দেখা যাবে।',
        },
        {
          t: 'list',
          items: [
            'একটা বোর্ডে সর্বোচ্চ কতজন একসাথে edit করে? কতজন শুধু দেখে (ওয়েবিনার)?',
            'দুজন একসাথে একই আকৃতি দুই দিকে টানলে কী হবে?',
            'Sticky note-এর লেখায় দুজন একসাথে টাইপ করলে?',
            'কার্সর আর আঁকা — দুটো কি একইভাবে সংরক্ষণ করতে হবে?',
            'Offline কতক্ষণ পর্যন্ত সমর্থন করতে হবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'বোর্ডকে **object-এর map** হিসেবে ভাবুন: `object_id → {type, x, y, color, text, ...}`। Conflict হয় শুধু যখন দুজন **একই object-এর একই property** একসাথে বদলায় — একজন রং, আরেকজন অবস্থান বদলালে দুটোই রাখা যায়। একই property-তে শেষ লেখা জেতে (LWW) — whiteboard-এ এটা সাধারণত গ্রহণযোগ্য।' },
            { q: 'হিন্ট ২', a: 'প্রতিটি বোর্ডের জন্য একটা **board session সার্ভার** (মালিক) রাখুন — সব op সেখানে আসে, সে ক্রম ঠিক করে সবাইকে পাঠায় এবং op log ও snapshot সংরক্ষণ করে। কার্সর/presence আলাদা পথে, শুধু broadcast — কখনো সংরক্ষণ নয়। Sticky note-এর লেখার মতো অক্ষর-স্তরের collaborative text-এর জন্য CRDT text (Yjs/Automerge-ধরনের)।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** বোর্ড তৈরি ও শেয়ার; object যোগ/বদল/মোছা; লাইভ সিঙ্ক (< ২০০ ms অন্যদের স্ক্রিনে); কার্সর ও presence; offline edit ও পরে merge; per-user undo; version history। NFR: কোনো গৃহীত edit হারাবে না; একটা বোর্ডে ৫০ জন editor + হাজারো viewer; বোর্ডে ১০ হাজার+ object।\n\n**Estimation (ধরা যাক):** ১০ লাখ DAU; peak-এ ৫০ হাজার সক্রিয় বোর্ড, গড়ে ৫ জন করে = ২.৫ লাখ ইউজার। Edit: প্রতি সক্রিয় ইউজার গড়ে ১ op/s → **২.৫ লাখ op/s** ingress, প্রতিটি ৪ জনকে broadcast → ১০ লাখ msg/s। কার্সর: ১০ Hz-এ throttle → ২৫ লাখ msg/s ingress, ×৪ broadcast = ১ কোটি msg/s — তাই কার্সর batch করে (১০০ ms-এ একবার সব কার্সর একসাথে) পাঠানো। বোর্ডের আকার: ১০ হাজার object × ৩০০ byte = ৩ MB snapshot। মোট ৫ কোটি বোর্ড × গড় ২০০ KB = ১০ TB snapshot — object storage-এ।\n\n**API:** `POST /boards` · `GET /boards/{id}` → metadata + সর্বশেষ snapshot URL + snapshot-এর পরের op · `WS /boards/{id}/live` — client → server: `op{op_id, object_id, changes:{prop: value}, base_seq}`, `presence{cursor, selection}`; server → client: `ack{op_id, seq}`, `ops[{seq, user, object_id, changes}]`, `presence_batch`।\n\n**Data model:** বোর্ড metadata ও permission PostgreSQL-এ। বোর্ডের অবস্থা: `objects: Map<object_id, {props: Map<prop, {value, seq}>, deleted}>`। Op log: `(board_id, seq) → op` — Cassandra বা Kafka-তে append; প্রতি ৫০০ op বা ১ মিনিটে snapshot S3-এ। z-order (কোনটা উপরে) **fractional index** দিয়ে — দুটো object-এর মাঝে নতুন object বসাতে মাঝামাঝি একটা key (যেমন "a" ও "b"-এর মাঝে "an"), বাকিদের re-number করতে হয় না।\n\n**Architecture:** Client → WebSocket gateway → board_id দিয়ে consistent hashing বা lease-ভিত্তিক routing → **Board Session Server** (বোর্ডের অবস্থা মেমরিতে, op ক্রম দেয়, broadcast, op log-এ লেখে) → op log store + snapshot store। Presence একই session সার্ভারে কিন্তু সংরক্ষণহীন।\n\n**Deep dive:** (১) **Conflict:** server-এর seq দিয়ে property-স্তরে LWW — server-ই চূড়ান্ত ক্রম ঠিক করে, তাই সব client শেষ পর্যন্ত একই অবস্থায় (convergence)। Client নিজের op সাথে সাথে স্থানীয়ভাবে দেখায় (optimistic), server-এর ack-এর অপেক্ষায় থাকা op-গুলো অন্যদের op-এর উপরে আবার প্রয়োগ করে। (২) **Delete বনাম edit:** একজন মুছল, আরেকজন একই সময়ে সরাল — tombstone রাখা, মোছা জেতে (বা নীতি অনুযায়ী)। (৩) **Text:** sticky note-এর লেখায় LWW হলে একজনের টাইপ করা পুরো লেখা হারাবে — তাই text property-তে CRDT sequence, যেখানে প্রতিটি অক্ষরের অনন্য id। (৪) **Undo:** প্রতি ইউজারের নিজের op-এর inverse stack — undo = নতুন op (আগের মান ফিরিয়ে), অন্যের কাজ উল্টায় না। (৫) **Offline:** client op-গুলো local queue-তে (IndexedDB) রাখে; ফিরে এসে `base_seq` সহ পাঠায়; server LWW-তে মেলায়।\n\n**Trade-off:** কেন্দ্রীয় সার্ভার-কর্তৃত্ব (Figma-র প্রকাশিত পদ্ধতির মতো) সহজ ও কম metadata, কিন্তু সার্ভার ছাড়া peer-to-peer চলে না; পূর্ণ CRDT সার্ভার ছাড়াই merge করে কিন্তু metadata ও জটিলতা বেশি। OT text-এ শক্তিশালী কিন্তু ঠিকভাবে বানানো কঠিন। Property-স্তরের LWW-তে একই property-তে একসাথে edit হলে একটা হারায় — আকৃতির অবস্থানে এটা গ্রহণযোগ্য, লেখায় নয়।\n\n**Failure handling:** (১) Session সার্ভার crash → lease শেষে নতুন সার্ভার মালিক হয়, শেষ snapshot + পরের op log replay করে অবস্থা বানায়; client reconnect করে unacked op আবার পাঠায় — `op_id` দিয়ে dedupe। (২) Op log লেখা ব্যর্থ → op ack না দেওয়া (client রেখে দেয়, আবার পাঠায়)। (৩) দুটো সার্ভার একই বোর্ডের মালিক ভাবছে (split brain) → lease-এর সাথে fencing token, op log-এ লেখার সময় যাচাই। (৪) ৫,০০০ viewer-এর ওয়েবিনার বোর্ড → viewer-দের আলাদা read-only fan-out স্তরে (CDN-এর মতো relay), session সার্ভার শুধু editor-দের সামলায়। (৫) বিশাল বোর্ড ধীর লোড → snapshot + viewport-ভিত্তিক ক্রমিক লোড।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Browser / ডেস্কটপ client', sub: 'local state + IndexedDB queue', kind: 'client' }],
            [{ label: 'WebSocket Gateway', sub: 'board_id → মালিক সার্ভার', kind: 'gateway' }, { label: 'Coordination (etcd)', sub: 'board lease + fencing', kind: 'other' }],
            [{ label: 'Board Session Server', sub: 'মেমরিতে অবস্থা, seq, broadcast', kind: 'service' }, { label: 'Presence', sub: 'কার্সর batch, সংরক্ষণহীন', kind: 'service' }],
            [{ label: 'Op log', sub: 'Cassandra / Kafka', kind: 'queue' }, { label: 'Snapshot store', sub: 'S3', kind: 'storage' }, { label: 'Metadata + ACL', sub: 'PostgreSQL', kind: 'db' }],
          ],
          caption: 'আমাদের ডিজাইন — প্রতিটি বোর্ডের একটা মালিক; durability = op log + snapshot, কার্সর কখনো disk ছোঁয় না',
        },

        { t: 'h', text: 'সমস্যা ২: Email Service (Gmail-এর মৌলিক অংশ)' },
        {
          t: 'p',
          text: 'একটা বড় ইমেইল সেবা ডিজাইন করুন: ইউজার ইমেইল পাঠায় ও পায় (অন্য ডোমেইনের সাথে SMTP-তে), inbox-এ label ও thread অনুযায়ী দেখে, পুরনো ইমেইল সার্চ করে, attachment রাখে, আর spam আলাদা থাকে। মোবাইল অ্যাপে নতুন ইমেইল সাথে সাথে notification।',
        },
        {
          t: 'list',
          items: [
            'কত ইউজার, প্রতিজন দিনে কত ইমেইল পায়, গড় আকার কত?',
            'Search কি নিজের mailbox-এর মধ্যে, নাকি সবার মধ্যে?',
            'অন্য সার্ভার থেকে আসা ইমেইল গ্রহণের পর আমাদের সিস্টেম crash করলে কী হয়?',
            'প্রাপকের সার্ভার সাময়িক বন্ধ হলে পাঠানো ইমেইলের কী হবে?',
            'একটা কোম্পানির ১ লাখ কর্মীকে একই ইমেইল — ১ লাখ কপি রাখবেন?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'দুটো আলাদা পথ: **inbound** (MX record → SMTP receiver → spam/virus চেক → mailbox-এ লেখা) আর **outbound** (ইউজার পাঠায় → queue → SMTP sender → প্রাপকের সার্ভার)। SMTP নিজেই store-and-forward protocol: আমরা `250 OK` বলার আগে ইমেইল টেকসইভাবে লিখতে হবে, তাহলে crash হলে প্রেরক সার্ভার আবার চেষ্টা করবে।' },
            { q: 'হিন্ট ২', a: 'প্রায় সব কাজ একজন ইউজারের mailbox-এর মধ্যে — তাই সবকিছু **user_id দিয়ে partition** করুন: metadata, label, thread, এমনকি search index। ইমেইলের body ও attachment আলাদা blob storage-এ, content hash দিয়ে (একই attachment একবার রাখা)।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** পাঠানো/পাওয়া (SMTP), inbox/label/thread দেখা, পড়া/না-পড়া, archive/delete, নিজের mailbox-এ full-text search, attachment, spam ফিল্টার, push notification, মোবাইল/ডেস্কটপের incremental sync। NFR: গৃহীত ইমেইল কখনো হারাবে না; নিজের mailbox-এ read-your-writes; inbox লোড p99 < ৩০০ ms; উচ্চ availability।\n\n**Estimation (ধরা যাক):** ৫ কোটি ইউজার × দিনে ৪০টা ইমেইল = **২০০ কোটি ইমেইল/দিন** ≈ ২৩ হাজার/s গড়, peak ~৭০ হাজার/s। গড় আকার ৫০ KB (বেশিরভাগ ছোট, কিছু বড় attachment) → **দিনে ~১০০ TB** নতুন ডেটা (২০০ কোটি × ৫০ KB)। Attachment dedupe ও compression-এ উল্লেখযোগ্য সাশ্রয়। Metadata প্রতি ইমেইল ~১ KB → দিনে ২ TB। প্রতি ইউজারের quota ধরা যাক ১৫ GB → মোট সর্বোচ্চ ৭৫০ PB — কিন্তু গড় ব্যবহার অনেক কম।\n\n**API:** ডোমেইনের মধ্যে: SMTP (পোর্ট ২৫, STARTTLS)। Client: `GET /messages?label=INBOX&cursor=` · `GET /threads/{id}` · `POST /messages/send` (multipart, idempotency key) · `POST /messages/{id}/modify {add_labels, remove_labels}` · `GET /messages?q=from:rahim invoice` · `GET /history?since=H` (শেষ sync-এর পর কী বদলেছে)। পুরনো client-এর জন্য IMAP gateway।\n\n**Data model:** `messages(user_id, message_id, thread_id, labels, from, to, subject, snippet, date, size, body_ref, flags)` — Bigtable/Cassandra-র মতো wide-column store-এ partition key = user_id। `threads(user_id, thread_id, message_ids, last_date)`। Blob store: raw MIME/attachment, key = SHA-256 (content-addressed)। প্রতি mailbox-এর **history log** (`user_id, history_id, change`) — incremental sync-এর জন্য। Search: প্রতি ইউজারের ছোট inverted index, user_id দিয়ে shard।\n\n**Architecture:** Inbound: DNS MX → SMTP receiver ফ্লিট → durable inbound queue → Filter pipeline (SPF/DKIM/DMARC যাচাই, প্রেরকের reputation, ML spam score, virus স্ক্যান) → Delivery worker (প্রতি প্রাপকের mailbox-এ metadata লেখা, blob সংরক্ষণ, index, history, push)। Outbound: Send API → outbound queue → SMTP sender (DKIM সই, প্রাপক ডোমেইনের MX খোঁজা, retry) → bounce প্রসেসিং।\n\n**Deep dive:** (১) **Authentication:** SPF (কোন IP এই ডোমেইনের হয়ে পাঠাতে পারে), DKIM (ইমেইলে cryptographic সই), DMARC (দুটো ব্যর্থ হলে কী করতে হবে) — spoofing ঠেকায় ও spam score-এ বড় সংকেত। (২) **Threading:** `Message-ID`, `In-Reply-To`, `References` header দিয়ে; না থাকলে subject (Re:/Fwd: বাদ দিয়ে) + অংশগ্রহণকারী দিয়ে অনুমান। (৩) **Label বনাম folder:** label = একটা ইমেইলের একাধিক ট্যাগ (set), folder = একটা জায়গা; label মডেলে “move” মানে label বদল। (৪) **বড় distribution list:** body একবার blob-এ, প্রতি প্রাপকের mailbox-এ শুধু metadata row (১ KB) — ১ লাখ × ১ KB = ১০০ MB, body-র ১ লাখ কপি নয়। (৫) **Incremental sync:** client শেষ history_id মনে রাখে, শুধু পরের পরিবর্তন চায় — পুরো inbox আবার নামায় না। (৬) **Outbound reputation:** নতুন IP ধীরে ধীরে “warm up”, প্রতি ডোমেইনে পাঠানোর হার সীমা, bounce ও spam অভিযোগ মনিটর।\n\n**Trade-off:** প্রতি-ইউজার search index ছোট ও সহজে shard হয়, কিন্তু সবার মধ্যে সার্চ (admin eDiscovery) কঠিন — সেটা আলাদা ব্যবস্থা। Raw MIME রাখা (বিশ্বস্ত, যেকোনো সময় আবার parse) বনাম parsed রাখা (দ্রুত দেখানো) — দুটোই: raw blob-এ, parsed metadata DB-তে। Aggressive spam ফিল্টার = কম spam কিন্তু জরুরি ইমেইল spam-এ যাওয়ার ঝুঁকি।\n\n**Failure handling:** (১) Receiver crash `250` বলার আগে → প্রেরক সার্ভার retry করবে (SMTP-র নিয়ম); তাই durable queue-তে লেখার পরেই `250`। (২) Mailbox store বা index ধীর → inbound queue জমা রাখে, delivery পরে; index দেরিতে হলেও ইমেইল inbox-এ দেখায়। (৩) প্রাপকের সার্ভার `4xx` (সাময়িক) → exponential backoff-এ কয়েক দিন পর্যন্ত retry, তারপর প্রেরককে bounce বার্তা; `5xx` (স্থায়ী) → সাথে সাথে bounce। (৪) Spam ফিল্টার সার্ভিস বন্ধ → ইমেইল গ্রহণ চলবে, কিন্তু সাময়িকভাবে কম আত্মবিশ্বাসী নিয়মে বা পরে আবার স্ক্যান — ইমেইল প্রত্যাখ্যান নয়। (৫) Duplicate delivery (retry-তে) → `Message-ID` + প্রাপক দিয়ে dedupe।',
            },
          ],
        },
        {
          t: 'flow',
          steps: [
            { label: 'প্রেরকের সার্ভার', sub: 'MX lookup', kind: 'client' },
            { label: 'SMTP Receiver', sub: 'TLS, durable লেখার পর 250', kind: 'gateway' },
            { label: 'Inbound queue', kind: 'queue' },
            { label: 'Filter pipeline', sub: 'SPF/DKIM/DMARC, spam, virus', kind: 'worker' },
            { label: 'Delivery', sub: 'metadata + blob + index', kind: 'service' },
            { label: 'Mailbox store', sub: 'user_id partition', kind: 'db' },
            { label: 'Push', sub: 'মোবাইল notification', kind: 'other' },
          ],
          caption: 'Inbound পথ — SMTP-র store-and-forward নীতির কারণে “250 OK”-র আগে টেকসই লেখা বাধ্যতামূলক',
        },

        { t: 'h', text: 'সমস্যা ৩: Metrics / Time-series Monitoring (Prometheus-এর মতো)' },
        {
          t: 'p',
          text: 'একটা কোম্পানির পুরো infrastructure-এর জন্য metrics সিস্টেম ডিজাইন করুন: ১ লাখ সার্ভার/container থেকে CPU, memory, রিকোয়েস্ট সংখ্যা, latency histogram ইত্যাদি সংগ্রহ, ১৫ দিন পূর্ণ resolution-এ ও ১ বছর কম resolution-এ রাখা, Grafana ড্যাশবোর্ডে query, আর নিয়ম অনুযায়ী alert। এবার storage engine-টাও আপনার ডিজাইন।',
        },
        {
          t: 'list',
          items: [
            'কতগুলো সক্রিয় time series? কত সেকেন্ড পরপর sample?',
            'Pull (সিস্টেম গিয়ে নেয়) না push (target পাঠায়)?',
            'একটা sample (timestamp + float) কত byte-এ রাখা সম্ভব?',
            'কেউ label-এ `user_id` বসিয়ে দিলে কী হবে?',
            'Monitoring সিস্টেম নিজে বন্ধ হলে alert কে দেবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'Time series ডেটার বৈশিষ্ট্য কাজে লাগান: timestamp-গুলো প্রায় সমান ব্যবধানে (১৫ s, ১৫ s, ১৫ s...) — তাই **delta-of-delta** প্রায়ই শূন্য, ১ bit-এ রাখা যায়। মানগুলো ধীরে বদলায় — আগের মানের সাথে **XOR** করলে বেশিরভাগ bit শূন্য। Facebook-এর Gorilla পেপারের এই কৌশলে গড়ে ~১.৪ byte/sample।' },
            { q: 'হিন্ট ২', a: 'একটা series = metric নাম + label-এর সেট। প্রতিটি অনন্য label সমন্বয় নতুন series — `user_id` label মানে লাখো series (**cardinality explosion**), index মেমরিতে ধরবে না। Series খোঁজার জন্য **inverted index**: `label=value → series id-র posting list`, query-তে posting list-গুলোর intersection।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** pull-ভিত্তিক scrape (service discovery সহ), short-lived job-এর জন্য push; PromQL-ধরনের query (rate, sum by, histogram quantile); recording ও alerting rule; ১৫ দিন raw, ১ বছর downsampled; multi-tenant (প্রতি টিমের সীমা)। NFR: ingestion কখনো query-র কারণে থামবে না; সাম্প্রতিক ডেটার query p99 < ১ s; monitoring সিস্টেম বাকি সব থেকে আলাদা failure domain-এ।\n\n**Estimation (ধরা যাক):** ১ লাখ target × ১,০০০ series = **১০ কোটি সক্রিয় series**; ১৫ s পরপর → **~৬৭ লাখ sample/s**। Compression-এ ~১.৪ byte/sample → ~৯.৪ MB/s → দিনে **~৮১০ GB**, ১৫ দিনে **~১২ TB** (replication ×৩ ধরলে ৩৬ TB)। Downsampled (৫ মিনিটে একটা, min/max/sum/count) ১ বছর: ২০ গুণ কম ঘনত্ব কিন্তু ৪টা মান → raw-এর প্রায় ১/৫ হারে, বছরে ~৬০ TB। মেমরি: head block-এ প্রতি series ~কয়েক KB (label, index, চলমান chunk) → ১০ কোটি × ~৩ KB ≈ **৩০০ GB RAM** — এক মেশিনে নয়, অনেক ingester-এ shard।\n\n**API:** target-এ `GET /metrics` (text format: `http_requests_total{method="GET",code="200"} 1027`) · `POST /api/v1/push` (remote write, protobuf + snappy) · `GET /api/v1/query?query=sum(rate(http_requests_total[5m])) by (service)` · `GET /api/v1/query_range?...&step=30s` · rule ফাইল (YAML) · Alertmanager-এ `POST /api/v2/alerts`।\n\n**Data model:** series id = hash(metric + sorted labels)। **Head block** (সাম্প্রতিক ~২ ঘণ্টা) মেমরিতে + WAL; প্রতিটি series-এর চলমান compressed chunk (~১২০ sample)। ২ ঘণ্টা পর immutable **block**-এ: chunk ফাইল + index (label → posting list, series → chunk অবস্থান) + tombstone। পরে ছোট block মিলিয়ে বড় block (compaction), পুরনো block object storage-এ।\n\n**Architecture:** Scraper (target hash অনুযায়ী shard, service discovery থেকে তালিকা) → Distributor (series hash দিয়ে ৩টা ingester-এ replicate) → Ingester (head block + WAL, ২ ঘণ্টা পর block → S3) → Querier (সাম্প্রতিক = ingester, পুরনো = store gateway → S3) → Query frontend (দীর্ঘ পরিসর দিনে ভাগ, ফল cache) → Grafana। Ruler → Alertmanager (dedupe, group, route, silence) → PagerDuty/Slack/SMS। (Cortex/Mimir/Thanos-ধরনের প্রকাশ্য ওপেন সোর্স আর্কিটেকচারের মতো।)\n\n**Deep dive:** (১) **Gorilla compression:** timestamp: প্রথমটা পুরো, তারপর delta, তারপর delta-of-delta (০ হলে ১ bit); মান: আগের মানের সাথে XOR, শূন্য হলে ১ bit, নইলে শুধু অর্থবহ bit-এর অংশ। (২) **Counter ও `rate()`:** counter শুধু বাড়ে, process restart-এ শূন্যে ফেরে — `rate()` এই reset শনাক্ত করে সামলায়; তাই counter পাঠানো gauge-এর চেয়ে নিরাপদ (scrape হারালেও rate ঠিক থাকে)। (৩) **Histogram:** latency-কে bucket-এ (`le="0.1"`, `le="0.5"`...) গোনা, সার্ভার-পাশে quantile হিসাব — অনেক instance জুড়ে যোগ করা যায় (summary-তে যায় না)। (৪) **Cardinality সীমা:** প্রতি tenant ও প্রতি metric-এ সক্রিয় series সীমা, ছাড়ালে নতুন series প্রত্যাখ্যান ও alert; কোন metric সবচেয়ে বেশি series বানাচ্ছে তার রিপোর্ট। (৫) **Pull-এর সুবিধা:** `up` metric দিয়ে target বেঁচে আছে কিনা স্বাভাবিকভাবে জানা যায়; scrape হার কেন্দ্রীয়ভাবে নিয়ন্ত্রিত।\n\n**Trade-off:** Pull — health সংকেত বিনামূল্যে, কিন্তু NAT/firewall-এর পেছনে ও short-lived job-এ কঠিন; push — সহজ, কিন্তু কে চুপ হয়ে গেছে বোঝা কঠিন ও backpressure দরকার। Downsampling — খরচ কম, কিন্তু পুরনো ডেটায় spike হারায় (তাই max রাখা)। এক-মেশিনের Prometheus সহজ ও নির্ভরযোগ্য, distributed সংস্করণ scale করে কিন্তু অনেক বেশি চলমান অংশ।\n\n**Failure handling:** (১) Ingester crash → WAL replay; replication ×৩ তাই query চলতে থাকে, querier ফল dedupe করে। (২) Object storage সমস্যা → সাম্প্রতিক ডেটা ingester-এ থাকে, block upload পরে retry। (৩) একটা deploy হঠাৎ ১ কোটি নতুন series বানাল → tenant সীমা প্রত্যাখ্যান করে, বাকি সিস্টেম অক্ষত। (৪) ভারী query (১ বছর × সব series) → query frontend-এ সময় ও series সীমা, query আলাদা resource pool-এ, যাতে ingestion কখনো ক্ষতিগ্রস্ত না হয়। (৫) **কে পাহারাদারকে পাহারা দেবে** → একটা “dead man’s switch” alert যা সবসময় fire করে; বাইরের একটা সেবা সেটা না পেলে on-call-কে জানায়। আর HA জোড়া Prometheus একই target scrape করে, Alertmanager duplicate alert মেলায়।',
            },
          ],
        },
        {
          t: 'calc',
          title: 'Time series storage-এর আকার',
          rows: [
            { label: 'সক্রিয় series', expr: '১ লাখ target × ১,০০০', value: '১০ কোটি' },
            { label: 'Sample হার', expr: '১০ কোটি ÷ ১৫ s', value: '~৬৭ লাখ/s' },
            { label: 'Compressed লেখা', expr: '৬৭ লাখ × ১.৪ byte', value: '~৯.৪ MB/s' },
            { label: 'দৈনিক', expr: '৯.৪ MB/s × ৮৬,৪০০', value: '~৮১০ GB' },
            { label: '১৫ দিন (এক কপি)', expr: '৮১০ GB × ১৫', value: '~১২ TB' },
            { label: 'Compression ছাড়া হলে (১৬ byte/sample)', expr: '৬৭ লাখ × ১৬ × ৮৬,৪০০ × ১৫', value: '~১৩৯ TB' },
          ],
          note: 'Gorilla-ধরনের compression প্রায় ১০ গুণের বেশি সাশ্রয় দেয় — এই কারণেই সাধারণ DB-তে metrics রাখা ব্যয়বহুল।',
        },

        { t: 'h', text: 'সমস্যা ৪: CI/CD Build System' },
        {
          t: 'p',
          text: '২,০০০ ইঞ্জিনিয়ারের একটা কোম্পানির জন্য CI/CD প্ল্যাটফর্ম ডিজাইন করুন (GitHub Actions / GitLab CI-এর মতো)। প্রতিটি push বা merge request-এ pipeline চলবে — build, test, security scan, artifact তৈরি — আর main branch-এ merge হলে staging ও তারপর অনুমোদন নিয়ে production-এ deploy। লাইভ log দেখা যাবে, ব্যর্থ job আবার চালানো যাবে, আর খারাপ deploy স্বয়ংক্রিয়ভাবে ফিরিয়ে আনা যাবে।',
        },
        {
          t: 'list',
          items: [
            'দিনে কত pipeline? প্রতিটিতে কতগুলো job, গড় সময় কত?',
            'বাইরের কেউ (fork থেকে pull request) কোড পাঠালে সেটা কি secrets দেখতে পাবে?',
            'একই dependency প্রতিবার নামানো ও build করা — কীভাবে এড়াবেন?',
            'Flaky test (কখনো পাস, কখনো ফেল) কীভাবে সামলাবেন?',
            'Production deploy-এ কী কী ধাপ ও নিরাপত্তা থাকবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'Pipeline = job-এর একটা **DAG** (build → [unit test, lint, scan] → package → deploy)। একটা scheduler প্রস্তুত job-গুলো queue-তে দেয়, আর **runner**-রা (VM/container) queue থেকে **pull** করে চালায় — runner-কে বাইরে থেকে connection নিতে হয় না, শুধু outbound। Runner হোক **ephemeral**: প্রতিটি job-এর জন্য নতুন, শেষে ধ্বংস।' },
            { q: 'হিন্ট ২', a: 'Cache-কে **content-addressed** করুন: key = ইনপুটের hash (lockfile-এর hash, বা build ধাপের সব input ফাইলের hash)। একই input = একই output, তাই আগের ফল নিরাপদে পুনর্ব্যবহার। Deploy-এ **একবার build, বহুবার deploy** — staging-এ পরীক্ষিত হুবহু একই artifact production-এ যায়।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** git ইভেন্টে pipeline (YAML কনফিগ), job DAG, parallel চালানো, লাইভ log, artifact ও cache, secrets, manual approval, environment অনুযায়ী deploy, canary ও স্বয়ংক্রিয় rollback, retry, অডিট। NFR: queue-তে অপেক্ষা সাধারণত < ১ মিনিট; runner বিচ্ছিন্ন ও নিরাপদ; scheduler বন্ধ হলেও job হারাবে না।\n\n**Estimation (ধরা যাক):** ২,০০০ ইঞ্জিনিয়ার × দিনে ১০ push = **২০,০০০ pipeline/দিন**; প্রতিটিতে ১০টা job × গড় ৮ মিনিট = ৮০ runner-মিনিট → দিনে **১৬ লাখ runner-মিনিট** ≈ ২৪ ঘণ্টায় গড়ে ~১,১০০ runner ব্যস্ত; অফিস সময়ে (৮ ঘণ্টায় ৮০%) peak **~২,৭০০–৩,০০০ একসাথে runner** → autoscaling জরুরি, রাতে প্রায় শূন্য। Log: ২ লাখ job × ~১ MB = ২০০ GB/দিন। Artifact: ২০,০০০ × ৩০০ MB = ৬ TB/দিন → ৩০ দিন retention + content dedupe।\n\n**API:** `POST /hooks/git` (webhook, signature যাচাই) · `GET /pipelines/{id}` · `GET /jobs/{id}/log?offset=` + লাইভ tail (WebSocket/SSE) · `POST /jobs/{id}/retry` · `POST /deployments {service, artifact_digest, environment}` · `POST /deployments/{id}/approve` · runner-এর দিকে: `POST /runner/jobs/request` (long-poll) · `POST /runner/jobs/{id}/heartbeat` · `PATCH /runner/jobs/{id} {status}`।\n\n**Data model:** `pipelines(id, repo, commit_sha, ref, trigger, status, created_at)` · `jobs(id, pipeline_id, name, needs[], status, runner_id, attempt, started_at, finished_at)` · log: চলমান অবস্থায় Redis/stream-এ chunk, শেষে S3-এ · artifact ও cache: S3-এ `sha256/...`, metadata DB-তে · `deployments(id, service, env, artifact_digest, status, approved_by, started_at)` · secrets আলাদা vault-এ।\n\n**Architecture:** Git সার্ভার → webhook → Pipeline Service (YAML parse → DAG, DB-তে) → Scheduler (প্রস্তুত job → priority queue; প্রতি টিমে ন্যায্য ভাগ) → Runner fleet (autoscaled ephemeral VM/container, job pull করে) → Log Service, Artifact/Cache store, Container registry → Deploy Orchestrator (environment ধাপ, approval, canary বিশ্লেষণ metrics থেকে, rollback)।\n\n**Deep dive:** (১) **নিরাপত্তা:** fork থেকে আসা PR-এর job-এ secrets নেই, আলাদা runner pool-এ; production deploy শুধু protected branch থেকে; long-lived key-র বদলে job-ভিত্তিক স্বল্পমেয়াদি token (OIDC দিয়ে cloud-এ role নেওয়া)। (২) **Cache:** dependency cache (key = lockfile hash), remote build cache (Bazel-ধরনের — প্রতিটি build action-এর input hash → output), Docker layer cache। (৩) **Test sharding:** ২০ মিনিটের test suite ১০টা runner-এ ভাগ, আগের রানের সময় দেখে সমান ভাগ। (৪) **Flaky test:** ব্যর্থ test আবার চালিয়ে পাস হলে “flaky” চিহ্নিত, পরিসংখ্যান রাখা, বারবার flaky হলে quarantine (pipeline আটকায় না) ও মালিককে ticket। (৫) **Merge queue:** main-এ সরাসরি merge না করে queue-তে — প্রতিটি PR সর্বশেষ main-এর সাথে মিলিয়ে test, যাতে main সবসময় সবুজ। (৬) **Progressive deploy:** canary ১% → ১০% → ৫০% → ১০০%, প্রতিটি ধাপে error rate ও latency স্বয়ংক্রিয় তুলনা, খারাপ হলে rollback। (৭) **Supply chain:** artifact সই, SBOM, immutable digest দিয়ে deploy (tag নয়)।\n\n**Trade-off:** Ephemeral runner = পরিষ্কার ও নিরাপদ, কিন্তু প্রতিবার ঠান্ডা শুরু (cache নামাতে সময়); persistent runner = দ্রুত কিন্তু আগের job-এর অবশিষ্ট ও নিরাপত্তা ঝুঁকি — warm pool ও remote cache মাঝামাঝি সমাধান। Merge queue main-কে সবুজ রাখে কিন্তু merge-এর গতি কমায় (batching দিয়ে উন্নতি)। কঠোর approval = নিরাপদ, ধীর।\n\n**Failure handling:** (১) Runner মাঝপথে মারা গেল → heartbeat বন্ধ, scheduler job-কে আবার queue-তে (attempt+১); job-এর ধাপগুলো যতটা সম্ভব idempotent। (২) Scheduler/DB বন্ধ → git webhook-গুলো একটা durable queue-তে জমা, ফিরলে প্রসেস; হারানো webhook ধরতে নিয়মিত repo poll করে reconciliation। (৩) Deploy-এর পর error বাড়ল → canary বিশ্লেষণ স্বয়ংক্রিয় rollback আগের artifact digest-এ। (৪) একটা খারাপ কনফিগ বা content update সব জায়গায় একসাথে গেল → **staged rollout সব কিছুর জন্য**, শুধু কোড নয় — কনফিগ, feature flag, rule ফাইলেও। (৫) Cloud quota শেষ, runner বাড়ছে না → queue দৈর্ঘ্যে alert, production hotfix pipeline-এর জন্য সংরক্ষিত runner pool।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'Git সার্ভার', sub: 'push, MR, merge', kind: 'client' }],
            [{ label: 'Webhook ingest', sub: 'durable queue', kind: 'queue' }, { label: 'Pipeline Service', sub: 'YAML → DAG', kind: 'service' }],
            [{ label: 'Scheduler', sub: 'priority, টিম-ভিত্তিক fairness', kind: 'service' }, { label: 'Job queue', kind: 'queue' }],
            {
              label: 'Runner fleet (autoscaled, ephemeral)',
              nodes: [
                { label: 'Trusted runners', sub: 'secrets সহ', kind: 'worker' },
                { label: 'Untrusted runners', sub: 'fork PR, secrets নেই', kind: 'worker' },
              ],
            },
            [{ label: 'Log store', sub: 'লাইভ tail + S3', kind: 'storage' }, { label: 'Artifact / Cache', sub: 'content-addressed', kind: 'storage' }, { label: 'Pipeline DB', kind: 'db' }],
            [{ label: 'Deploy Orchestrator', sub: 'canary, approval, rollback', kind: 'service' }],
          ],
          caption: 'আমাদের ডিজাইন — runner pull করে, তাই runner-এ কোনো inbound পোর্ট খোলা নেই; বিশ্বস্ত ও অবিশ্বস্ত কাজ আলাদা pool-এ',
        },

        { t: 'h', text: 'Example-data: একটা label কীভাবে monitoring ধসিয়ে দেয়' },
        {
          t: 'scenario',
          title: 'Checkout সার্ভিসে `customer_id` label যোগ হলো',
          intro: 'ধরা যাক একটা checkout সার্ভিস ৪০টা pod-এ চলে। Latency histogram-এ ১২টা bucket, ৫টা endpoint, ৪টা status code। এক ডেভেলপার debugging-এর জন্য `customer_id` label যোগ করে deploy করল। দিনে ২ লাখ আলাদা গ্রাহক checkout করে।',
          data: {
            head: ['অবস্থা', 'Series হিসাব', 'সক্রিয় series', 'প্রভাব'],
            rows: [
              ['আগে', '৪০ pod × ৫ endpoint × ৪ code × (১২ bucket + sum + count)', '১১,২০০', 'স্বাভাবিক'],
              ['customer_id যোগের ১ ঘণ্টা পর (২০ হাজার গ্রাহক)', '১১,২০০ × ~২০,০০০ (তাত্ত্বিক সর্বোচ্চ)', 'কোটির ঘরে পৌঁছাতে পারে', 'Ingester-এর মেমরি দ্রুত বাড়ছে'],
              ['বাস্তবে (প্রতি গ্রাহক কয়েকটা pod/endpoint)', '~২০,০০০ × ~১৪ × ~৩', '~৮–১০ লাখ', 'এক সার্ভিসেই আগের চেয়ে ~৮০ গুণ'],
              ['দিনের শেষে', '২ লাখ গ্রাহক', '~৮০ লাখ+', 'সীমা না থাকলে ingester OOM, সব টিমের monitoring বন্ধ'],
            ],
            caption: 'সংখ্যাগুলো আমাদের ধরে নেওয়া — মূল বিষয় হলো series সংখ্যা label মানের গুণফল অনুযায়ী বাড়ে',
          },
          steps: [
            'প্রতিটি নতুন customer_id মান নতুন series — আর histogram-এর প্রতিটি bucket আলাদা series, তাই গুণফল বিশাল।',
            'Head block-এ প্রতি series কয়েক KB মেমরি নেয় → লাখো series মানে কয়েক GB অতিরিক্ত RAM, দ্রুত বাড়তে থাকে।',
            'সীমা না থাকলে ingester out-of-memory হয়ে restart, WAL replay-তেও একই সমস্যা — ঠিক incident-এর সময় সব টিম অন্ধ।',
            'সমাধান: প্রতি tenant/metric-এ series সীমা (ছাড়ালে নতুন series প্রত্যাখ্যান + alert), আর উচ্চ-cardinality তথ্য (customer_id, request_id) metrics-এ নয়, **log বা trace**-এ।',
          ],
          result: 'Metrics = সমষ্টিগত সংখ্যা, কম cardinality। প্রতিটি অনন্য সত্তার তথ্য log ও trace-এর কাজ। এই পার্থক্য না বুঝলে monitoring নিজেই outage-এর কারণ হয়।',
        },

        {
          t: 'when',
          title: 'কখন CRDT, কখন সার্ভার-কর্তৃত্বের সহজ LWW',
          use: [
            { s: 'Offline-first অ্যাপ (নোট, টাস্ক) যেখানে দিনের পর দিন অফলাইনে edit হয়', why: 'CRDT সার্ভার ছাড়াই যেকোনো ক্রমে মেলালে একই ফল দেয় — দীর্ঘ অফলাইনের পর merge নিশ্চিত।' },
            { s: 'Collaborative লেখা (ডকুমেন্ট, sticky note-এর text)', why: 'অক্ষর-স্তরে দুজনের একসাথে টাইপ রাখতে sequence CRDT (বা OT) লাগে; LWW একজনের পুরো লেখা মুছে দেবে।' },
            { s: 'Peer-to-peer বা local-first, কেন্দ্রীয় সার্ভার নেই বা ঐচ্ছিক', why: 'CRDT-ই একমাত্র বাস্তব উপায় যেখানে কোনো চূড়ান্ত ক্রম নির্ধারক নেই।' },
            { s: 'Whiteboard-এ আকৃতির অবস্থান, রং — সার্ভার সবসময় আছে (এখানে সহজ LWW)', why: 'একই property-তে একসাথে edit বিরল ও হারালে ক্ষতি সামান্য; সার্ভার-কর্তৃত্বের LWW অনেক সহজ ও কম metadata।' },
          ],
          avoid: [
            { s: 'টাকা, স্টক, unique username — invariant রক্ষা জরুরি', why: 'CRDT শুধু convergence দেয়, “ব্যালান্স শূন্যের নিচে নয়” ধরনের নিয়ম নিশ্চিত করে না — এখানে consensus/transaction লাগে।' },
            { s: 'সবসময় অনলাইন, সাধারণ form-ভিত্তিক CRUD', why: 'Optimistic locking (version কলাম) যথেষ্ট; CRDT অপ্রয়োজনীয় জটিলতা।' },
            { s: 'Metadata বৃদ্ধি সামলানোর পরিকল্পনা নেই', why: 'Tombstone ও প্রতিটি অক্ষরের id জমে ডকুমেন্ট বিশাল হতে পারে — garbage collection ও compaction পরিকল্পনা লাগে।' },
            { s: 'Merge-এর ফল ব্যবসায়িকভাবে অর্থহীন হতে পারে (দুটো ভিন্ন দাম একসাথে সেট)', why: 'স্বয়ংক্রিয় merge নয়, মানুষকে conflict দেখিয়ে সিদ্ধান্ত নিতে দেওয়া ভালো।' },
          ],
        },
        {
          t: 'decide',
          title: 'Metrics-এর জন্য কোন store?',
          situation: 'একটা স্টার্টআপে ৮০০টা container, প্রতিটি ~৫০০ series, ১৫ s পরপর (~২৭ হাজার sample/s)। এখন সব metrics একটা PostgreSQL টেবিলে `(ts, name, labels JSONB, value)` হিসেবে যাচ্ছে, ড্যাশবোর্ড ধীর, disk দ্রুত ভরছে। কী করবেন?',
          options: [
            { label: 'PostgreSQL-এ আরো index ও বড় disk', ok: false, why: 'প্রতি sample-এ ~৫০–১০০ byte (row overhead + index) বনাম TSDB-তে ~১.৪ byte — সমস্যার মূল storage মডেল, index নয়।' },
            { label: 'Prometheus (বা সমমানের TSDB) + Grafana; দীর্ঘমেয়াদের জন্য পরে Thanos/Mimir-ধরনের object storage', ok: true, why: '২৭ হাজার sample/s ও ৪ লাখ series একটা Prometheus-এর জন্য সহজ; compression, label index ও PromQL তৈরি অবস্থায় আসে।' },
            { label: 'Elasticsearch-এ প্রতিটি sample একটা document', ok: false, why: 'Full-text search-এর জন্য তৈরি — numeric time series-এ storage ও মেমরি খরচ অনেক বেশি, aggregation ধীর।' },
            { label: 'প্রতিটি metric আলাদা CSV ফাইলে S3-এ', ok: false, why: 'সস্তা storage, কিন্তু query, alerting ও সাম্প্রতিক ডেটা দ্রুত দেখা — কিছুই হয় না।' },
          ],
        },
        {
          t: 'decide',
          title: 'Fork থেকে আসা Pull Request-এর CI',
          situation: 'আপনার ওপেন সোর্স প্রকল্পের CI-তে প্রতিটি PR-এ integration test চলে, যেখানে একটা cloud test অ্যাকাউন্টের API key লাগে। বাইরের অপরিচিত অবদানকারীরা fork থেকে PR পাঠায়। কীভাবে চালাবেন?',
          options: [
            { label: 'সব PR-এ একই runner-এ secrets সহ পুরো pipeline', ok: false, why: 'PR-এর কোড (বা পরিবর্তিত CI কনফিগ) secrets পড়ে বাইরে পাঠাতে পারে — supply chain আক্রমণের পরিচিত পথ।' },
            { label: 'Fork PR-এ secrets ছাড়া unit test ও lint ephemeral runner-এ; maintainer রিভিউ করে লেবেল দিলে তবেই secrets-সহ integration test, স্বল্পমেয়াদি সীমিত token দিয়ে', ok: true, why: 'অবিশ্বস্ত কোড কখনো secrets দেখে না, আর বিশ্বস্ত পর্যালোচনার পরে পূর্ণ পরীক্ষা। Token-এর সুযোগ ও মেয়াদ সীমিত থাকায় ফাঁস হলেও ক্ষতি কম।' },
            { label: 'বাইরের PR-এ কোনো CI চালাব না', ok: false, why: 'Maintainer-এর বোঝা বাড়ে ও অবদান ধীর হয়; secrets ছাড়া অনেক পরীক্ষা নিরাপদে চালানো যায়।' },
            { label: 'Secrets-কে base64 করে লুকিয়ে রাখব', ok: false, why: 'Encoding এনক্রিপশন নয় — যে কেউ decode করতে পারে।' },
          ],
        },
        {
          t: 'decide',
          title: 'Email search index-এর বিন্যাস',
          situation: '৫ কোটি ইউজারের ইমেইল সার্চ। প্রতি ইউজার শুধু নিজের mailbox-এ সার্চ করে, গড় mailbox-এ ২০ হাজার ইমেইল, কিন্তু কিছু ইউজারের ১০ লাখ+। Index কীভাবে সাজাবেন?',
          options: [
            { label: 'সবার ইমেইলের একটা বিশাল global inverted index, query-তে user_id filter', ok: false, why: 'প্রতিটি query সব shard-এ যায় (scatter-gather), “invoice”-এর মতো সাধারণ শব্দের posting list কোটি কোটি — অপচয় ও ধীর।' },
            { label: 'user_id দিয়ে shard করা প্রতি-ইউজার index — একটা query শুধু একটা shard-এ; খুব বড় mailbox-এর জন্য সময় অনুযায়ী আরো ভাগ', ok: true, why: 'Access pattern-এর সাথে মেলে — প্রতিটি সার্চ ছোট একটা index-এ, shard যোগ করে রৈখিক scale; বড় ইউজারের জন্য সময়-ভিত্তিক উপ-ভাগ।' },
            { label: 'কোনো index নয় — সার্চের সময় সব ইমেইল স্ক্যান', ok: false, why: '২০ হাজার ইমেইল × ৫০ KB = ১ GB স্ক্যান প্রতি query-তে — অগ্রহণযোগ্য latency ও খরচ।' },
            { label: 'শুধু subject ও sender-এ SQL LIKE query', ok: false, why: 'Body ও attachment-এর লেখা সার্চ হয় না, আর `LIKE \'%word%\'` index ব্যবহার করতে পারে না।' },
          ],
        },
      ],
      deep: [
        { t: 'h', text: 'ইন্টারভিউয়ারের follow-up প্রশ্ন ও মডেল উত্তর' },
        { t: 'h3', text: 'Collaborative Whiteboard — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'OT আর CRDT-র মূল পার্থক্য কী?', a: 'OT (Operational Transformation): op পাঠানো হয়, আর concurrent op এলে একটাকে অন্যটার আলোকে “রূপান্তর” করা হয় (যেমন আমার insert অবস্থান ৫-এ, তোমার insert ২-এ আগে হয়েছে, তাই আমারটা ৬-এ সরে)। সাধারণত একটা কেন্দ্রীয় সার্ভার ক্রম ঠিক করে; Google Docs-এর মতো সিস্টেমে প্রকাশ্যভাবে পরিচিত। CRDT: ডেটা স্ট্রাকচার এমনভাবে বানানো যে যেকোনো ক্রমে op প্রয়োগ করলে একই ফল — প্রতিটি অক্ষরের অনন্য id ও ক্রমের নিয়ম; সার্ভার ঐচ্ছিক, কিন্তু metadata বেশি।' },
            { q: 'একটা বোর্ডের মালিক সার্ভার নির্ধারণ কীভাবে করবেন, আর সার্ভার বেশি লোডে পড়লে?', a: 'board_id-কে consistent hashing দিয়ে সার্ভারে map, অথবা etcd-তে lease (`board/123 → server-7`)। Gateway প্রথম connection-এ মালিক খুঁজে রাখে। একটা সার্ভারে অনেক ব্যস্ত বোর্ড জমলে, lease ছেড়ে দিয়ে বোর্ড অন্য সার্ভারে সরানো (সব client reconnect করে snapshot নেয়) — তাই বোর্ড সরানো যেন সস্তা হয়। একটা বোর্ডের লোড এক সার্ভারের সীমা ছাড়ানো বিরল; ছাড়ালে editor/viewer আলাদা।' },
            { q: 'Client-এর optimistic আপডেট আর server-এর ক্রম মিলবে কীভাবে?', a: 'Client নিজের op সাথে সাথে দেখায় এবং “pending” তালিকায় রাখে। Server থেকে অন্যের op এলে client: pending op-গুলো উল্টে দেয় (বা মনে রাখে), server op প্রয়োগ করে, তারপর pending op আবার প্রয়োগ করে। নিজের op-এর ack এলে pending থেকে সরায়। Property-স্তরের LWW-তে এটা সহজ: server-এর মান আসলেও pending-এ একই property থাকলে local মানটাই দেখানো চলতে থাকে, কারণ server সেটা পরে পাবে এবং সেটাই জিতবে।' },
          ],
        },
        { t: 'h3', text: 'Email — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Spam ফিল্টার কীভাবে কাজ করে, কোন সংকেত সবচেয়ে শক্তিশালী?', a: 'স্তরে স্তরে: (১) connection স্তরে — প্রেরক IP-র reputation, blocklist, rate; (২) authentication — SPF/DKIM/DMARC পাস কিনা, ডোমেইনের বয়স ও ইতিহাস; (৩) content — ML মডেল (লেখা, link, attachment-এর ধরন); (৪) ইউজারের সংকেত — “spam রিপোর্ট”, “not spam”, যাদের সাথে আগে কথা হয়েছে। প্রেরকের reputation ও ইউজারের feedback সাধারণত সবচেয়ে শক্তিশালী; content সহজে বদলানো যায়।' },
            { q: 'Mobile client-কে নতুন ইমেইলের কথা কীভাবে জানাবেন, ব্যাটারি না খেয়ে?', a: 'Client নিজে বারবার poll না করে OS-এর push সেবা (APNs/FCM) ব্যবহার — delivery worker ইমেইল লিখে একটা notification ইভেন্ট দেয়, notification সার্ভিস ডিভাইসে push পাঠায়। অ্যাপ জেগে উঠে `GET /history?since=H` দিয়ে শুধু পরিবর্তনগুলো নামায়। Push-এ সংবেদনশীল বিষয়বস্তু কম রাখা; অনেক ইমেইল একসাথে এলে push একত্র করা।' },
            { q: 'ইউজার একটা ইমেইল মুছল — সত্যিই কখন মোছা হয়?', a: 'প্রথমে Trash label (৩০ দিন), তারপর metadata মুছে ফেলা। Blob content-addressed ও শেয়ার্ড হতে পারে (একই attachment অনেকের), তাই reference count বা পর্যায়ক্রমিক garbage collection — কেউ আর রেফার না করলে blob মোছা। Backup ও replica থেকে মুছতে সময় লাগে — আইনি নীতি (ডেটা মুছে ফেলার অধিকার) অনুযায়ী সময়সীমা নথিভুক্ত রাখতে হয়।' },
          ],
        },
        { t: 'h3', text: 'Time-series Monitoring — follow-up' },
        {
          t: 'qa',
          items: [
            { q: '`rate(http_requests_total[5m])` কীভাবে হিসাব হয়, আর counter reset হলে?', a: '৫ মিনিটের জানালার প্রথম ও শেষ sample-এর পার্থক্য ÷ সময় — প্রতি সেকেন্ডের গড় হার। মাঝে কোনো মান আগের চেয়ে কমে গেলে সেটা reset (process restart) ধরা হয়, এবং আগের মান যোগ করে ধারাবাহিকতা রাখা হয়। জানালার সীমানায় extrapolation-ও হয়। তাই জানালা অন্তত scrape interval-এর ৪ গুণ রাখার পরামর্শ, নইলে একটা scrape হারালে ফল লাফ দেয়।' },
            { q: 'Alert-এ “flapping” (বারবার fire ও resolve) কীভাবে কমাবেন?', a: 'নিয়মে `for: 5m` — শর্ত ৫ মিনিট টানা সত্য থাকলে তবেই fire। Threshold-এ hysteresis (fire ৯০%-এ, resolve ৮০%-এর নিচে)। Alertmanager-এ group (একই সার্ভিসের ৫০টা pod-এর alert একটা বার্তায়), inhibit (data center ডাউন হলে তার ভেতরের সব alert চাপা), আর symptom-ভিত্তিক alert (ইউজার কী অনুভব করছে — error rate, latency) cause-ভিত্তিকের (CPU ৮০%) চেয়ে বেশি।' },
            { q: 'Histogram quantile কেন “আনুমানিক”?', a: 'Histogram শুধু জানে কতগুলো মান কোন bucket-এ পড়েছে (যেমন ০.১–০.২৫ s-এ ৩০০টা), ভেতরে ঠিক কোথায় তা জানে না। p99 হিসাব করতে bucket-এর ভেতরে রৈখিক বিন্যাস ধরে interpolation করা হয়। তাই bucket-এর সীমা গুরুত্বপূর্ণ SLO মানের কাছাকাছি রাখতে হয়। নতুন native/exponential histogram ঘন ও স্বয়ংক্রিয় bucket দিয়ে নির্ভুলতা বাড়ায়।' },
          ],
        },
        { t: 'h3', text: 'CI/CD — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Remote build cache কীভাবে নিশ্চিত করে যে ভুল output পুনর্ব্যবহার হবে না?', a: 'Cache key = action-এর **সব** input-এর hash: source ফাইলগুলোর hash, compiler/tool-এর version, flag, environment variable, dependency-গুলোর hash। একটা input বদলালেই নতুন key। ঝুঁকি হলো “লুকানো input” (যেমন build-এর সময় বর্তমান তারিখ বা নেটওয়ার্ক থেকে কিছু নামানো) — তাই hermetic build (sandbox, নির্ধারিত tool) জরুরি। আর cache-এ লেখার অধিকার শুধু বিশ্বস্ত CI runner-এর, যাতে কেউ বিষাক্ত artifact ঢোকাতে না পারে।' },
            { q: 'Merge queue কীভাবে কাজ করে, আর ধীর হলে?', a: 'PR অনুমোদিত হলে queue-তে যায়। Queue PR-টাকে সর্বশেষ main + আগের queue-তে থাকা PR-গুলোর সাথে মিলিয়ে একটা অস্থায়ী branch বানায় ও test চালায়; সবুজ হলে main-এ merge। ধীরগতি কমাতে: কয়েকটা PR একসাথে batch করে test (ব্যর্থ হলে bisect), আর queue-তে পরপর কয়েকটা অবস্থান speculative-ভাবে parallel test। লাভ: “আমার branch-এ তো পাস করেছিল” কিন্তু main ভেঙে যাওয়া বন্ধ।' },
            { q: 'Database migration থাকা deploy কীভাবে নিরাপদে rollback করবেন?', a: 'Expand-contract পদ্ধতি: প্রথম deploy-এ শুধু schema বাড়ানো (নতুন কলাম, nullable), পুরনো ও নতুন দুই কোড-ই চলে; তারপর কোড নতুন কলাম ব্যবহার শুরু; ডেটা backfill; সবশেষে আলাদা deploy-এ পুরনো কলাম মোছা। প্রতিটি ধাপে কোড rollback নিরাপদ কারণ schema দুই version-কেই সমর্থন করে। ধ্বংসাত্মক migration (কলাম মোছা) কখনো কোডের সাথে একই deploy-এ নয়।' },
          ],
        },
        {
          t: 'incident',
          company: 'CrowdStrike',
          year: '২০২৪',
          title: 'একটা content update, লাখো Windows কম্পিউটার blue screen',
          what: '১৯ জুলাই ২০২৪-এ CrowdStrike-এর Falcon sensor-এর জন্য পাঠানো একটা ত্রুটিপূর্ণ content (কনফিগারেশন) update বিশ্বজুড়ে Windows কম্পিউটারকে crash ও boot loop-এ ফেলে দেয়। Microsoft-এর প্রকাশিত আনুমানিক হিসাবে প্রায় ৮৫ লাখ ডিভাইস প্রভাবিত হয়; এয়ারলাইন, ব্যাংক, হাসপাতাল, সম্প্রচারসহ বহু খাতে বিঘ্ন ঘটে।',
          why: 'কোম্পানির প্রকাশিত পর্যালোচনা অনুযায়ী এটা কোড release নয়, একটা “content” update ছিল যা kernel-স্তরের sensor পড়ে; validation-এ ত্রুটি ধরা পড়েনি, আর update-টা ধাপে ধাপে (staged/canary) না গিয়ে প্রায় একসাথে সব গ্রাহকের কাছে গিয়েছিল। অনেক যন্ত্র boot-ই হচ্ছিল না, তাই দূর থেকে ঠিক করাও কঠিন ছিল।',
          lessons: [
            'কনফিগ ও content update-ও কোডের মতো ঝুঁকিপূর্ণ — একই staged rollout ও canary নিয়ম প্রযোজ্য',
            'Canary ধাপে স্বয়ংক্রিয় স্বাস্থ্য সংকেত (crash rate) দেখে পরের ধাপ',
            'Rollback-এর পথ এমন হতে হবে যা ব্যর্থ অবস্থাতেও কাজ করে (যন্ত্র boot না হলেও)',
            'গ্রাহকদের update কখন নেবে তা নিয়ন্ত্রণের সুযোগ (N-1 নীতি) দেওয়া',
          ],
        },
        {
          t: 'solved',
          company: 'Figma',
          year: '২০১৯ (প্রকাশ্য ব্লগ)',
          title: 'Multiplayer editing — পূর্ণ CRDT নয়, সার্ভার-কর্তৃত্বের সহজ পথ',
          problem: 'একটা design ফাইলে অনেকে একসাথে edit করবে, সবার স্ক্রিন দ্রুত মিলবে, অথচ OT-র জটিলতা এড়াতে হবে।',
          impact: 'Collaboration ছিল পণ্যের মূল বৈশিষ্ট্য; ভুল merge বা ধীর সিঙ্ক ব্যবহারকারীর কাজ নষ্ট করত।',
          solution: 'কোম্পানির প্রকাশিত ব্লগ (“How Figma’s multiplayer technology works”) অনুযায়ী: প্রতিটি ডকুমেন্টের জন্য সার্ভারে একটা process যেটা কেন্দ্রীয় কর্তৃত্ব; ডকুমেন্টকে object → property map হিসেবে দেখা, একই property-তে conflict হলে শেষ মান জেতে (CRDT ধারণা থেকে অনুপ্রাণিত কিন্তু সার্ভার থাকায় সরল); শিশু object-এর ক্রমের জন্য fractional indexing।',
          result: 'সহজ মডেলে নির্ভরযোগ্য multiplayer — আমাদের whiteboard ডিজাইনের মূল ধারণা এখান থেকেই।',
          concepts: ['server-authoritative', 'property-level LWW', 'fractional indexing', 'CRDT'],
        },
        {
          t: 'solved',
          company: 'Facebook (Meta)',
          year: '২০১৫',
          title: 'Gorilla — in-memory time series database',
          problem: 'বিশাল পরিসরের monitoring ডেটা disk-ভিত্তিক store-এ রাখায় সাম্প্রতিক ডেটার query ধীর ছিল, অথচ incident-এর সময় শেষ কয়েক ঘণ্টার ডেটাই সবচেয়ে জরুরি।',
          impact: 'ধীর ড্যাশবোর্ড ও alert মানে সমস্যা ধরতে দেরি।',
          solution: 'VLDB ২০১৫-তে প্রকাশিত Gorilla পেপার অনুযায়ী: সাম্প্রতিক ডেটা মেমরিতে, timestamp-এ delta-of-delta আর মানে XOR compression — পেপারে গড়ে প্রায় ১.৩৭ byte প্রতি data point উল্লেখ করা হয়েছে।',
          result: 'এই compression কৌশল পরে Prometheus-সহ অনেক TSDB-র chunk encoding-এ প্রভাব ফেলে।',
          concepts: ['delta-of-delta', 'XOR compression', 'in-memory TSDB'],
        },
        { t: 'h', text: 'স্কোরিং রুব্রিক' },
        {
          t: 'table',
          head: ['দিক', 'দুর্বল', 'ভালো', 'চমৎকার'],
          rows: [
            ['মূল অন্তর্দৃষ্টি', 'সাধারণ “সার্ভিস + DB” ছক', 'সমস্যার বিশেষ দিক ধরেছেন (conflict, SMTP, compression, untrusted code)', 'বিশেষ দিক থেকে ডিজাইন বের করেছেন (property-LWW, 250-এর আগে durable, cardinality সীমা, ephemeral runner)'],
            ['Estimation', 'অনুপস্থিত', 'Series/sample, ইমেইল/দিন, runner-মিনিট হিসাব', 'Compression না থাকলে কত, peak autoscaling — সংখ্যা দিয়ে সিদ্ধান্ত'],
            ['Data model', 'একটা টেবিল', 'Partition key (user_id, board_id, series id) ঠিক', 'Op log + snapshot, content-addressed blob, head block + immutable block'],
            ['Failure', 'উল্লেখ নেই', 'Crash recovery (WAL, snapshot replay, retry)', 'Split brain-এ fencing, dead man’s switch, staged rollout সব কিছুর জন্য'],
            ['নিরাপত্তা', 'উল্লেখ নেই', 'SPF/DKIM, secrets আলাদা', 'Fork PR-এর হুমকি মডেল, স্বল্পমেয়াদি token, supply chain'],
            ['যোগাযোগ', 'একটানা বর্ণনা', 'কাঠামো মেনে', 'Trade-off নিজে থেকে তুলে ধরে ইন্টারভিউয়ারের সাথে সিদ্ধান্ত নিয়েছেন'],
          ],
        },
        {
          t: 'note',
          kind: 'info',
          title: 'সংযোগ',
          text: 'Realtime communication (লেভেল ৪), distributed lock ও fencing, clock (লেভেল ৫), observability ও deployment কৌশল (লেভেল ৬), search system ও notification (লেভেল ৭), আর সেট ৩-এর metrics pipeline — এই সেটের ভিত্তি।',
        },
      ],
      interview: [
        { q: 'Collaborative whiteboard-এ কার্সর আর আঁকা কেন আলাদাভাবে সামলাবেন?', a: 'কার্সর ক্ষণস্থায়ী ও অনেক ঘন (সেকেন্ডে ১০–৬০ বার), হারালে ক্ষতি নেই — পরের আপডেটেই ঠিক। তাই শুধু broadcast, batch করে, কখনো সংরক্ষণ নয়। আঁকা (op) কম ঘন কিন্তু টেকসই হতে হবে, ক্রম জরুরি, আর offline-এ জমা রাখতে হয় — তাই op log, ack, snapshot। দুটো একই পথে চালালে হয় কার্সরের জন্য অযথা storage খরচ, নয়তো আঁকার জন্য অপর্যাপ্ত নিশ্চয়তা।' },
        { q: 'SMTP receiver কখন `250 OK` বলবে, আর কেন সেটা গুরুত্বপূর্ণ?', a: 'শুধু ইমেইল টেকসইভাবে (replicated queue বা disk-এ) লেখার পরে। SMTP store-and-forward — `250` মানে দায়িত্ব এখন আমাদের, প্রেরক সার্ভার তার কপি মুছে ফেলবে। আগে বললে এবং তারপর crash হলে ইমেইল চিরতরে হারায়। পরে বললে crash-এ প্রেরক retry করে — বড়জোর duplicate, যা Message-ID দিয়ে dedupe করা যায়।' },
        { q: 'Time series database সাধারণ relational DB-র চেয়ে এত কম জায়গা নেয় কীভাবে?', a: 'Time series-এর বৈশিষ্ট্য কাজে লাগিয়ে: series-এর label একবারই রাখা হয় (প্রতি sample-এ নয়), sample-গুলো series অনুযায়ী chunk-এ ক্রমানুসারে থাকে। Timestamp প্রায় সমান ব্যবধানে বলে delta-of-delta প্রায়ই শূন্য (১ bit), মান ধীরে বদলায় বলে আগের মানের সাথে XOR-এ বেশিরভাগ bit শূন্য। ফলে ১৬ byte-এর sample গড়ে ~১–২ byte। Relational DB-তে প্রতিটি row-এর overhead আর index মিলে প্রায়ই ৫০ byte-এর বেশি।' },
        { q: 'Metrics-এ high cardinality label কেন বিপজ্জনক, আর বিকল্প কী?', a: 'প্রতিটি অনন্য label সমন্বয় একটা আলাদা series — user_id বা request_id-এর মতো label series সংখ্যাকে লাখ-কোটিতে নেয়। প্রতি series মেমরি (index, চলমান chunk) নেয়, তাই ingester OOM হয় এবং query ধীর হয়। বিকল্প: প্রতিটি অনন্য সত্তার তথ্য log বা trace-এ (যেখানে প্রতিটি ইভেন্ট আলাদা রেকর্ড হতেই পারে), metrics-এ শুধু কম cardinality মাত্রা (service, endpoint, status)। আর প্রতি tenant-এ series সীমা রক্ষাকবচ হিসেবে।' },
        { q: 'CI runner push না করে job pull করে কেন?', a: 'Runner শুধু outbound connection খোলে (long-poll), তাই runner-এ কোনো inbound পোর্ট বা public IP লাগে না — নিরাপত্তা ও firewall সহজ, আর অন্য network-এ (on-prem, অন্য cloud) runner রাখা যায়। Pull মডেলে runner নিজের ক্ষমতা অনুযায়ী কাজ নেয় — স্বাভাবিক backpressure, scheduler-কে প্রতিটি runner-এর অবস্থা জানতে হয় না। Runner মরলে heartbeat বন্ধ হয়, job আবার queue-তে।' },
        { q: '“একবার build, বহুবার deploy” কেন জরুরি?', a: 'প্রতিটি environment-এর জন্য আলাদা build করলে dependency version, build tool বা সময়ের পার্থক্যে staging-এ পরীক্ষিত binary আর production-এর binary আলাদা হতে পারে — তাহলে staging-এর পরীক্ষার মূল্য কমে যায়। একবার build করে immutable digest দিয়ে চিহ্নিত artifact staging, তারপর production-এ promote করলে ঠিক যেটা পরীক্ষিত সেটাই চলে। Environment-ভেদে পার্থক্য শুধু runtime কনফিগে।' },
        { q: 'Monitoring সিস্টেম নিজে বন্ধ হলে কীভাবে জানবেন?', a: 'Monitoring-কে বাকি infrastructure থেকে আলাদা failure domain-এ রাখা (আলাদা cluster, সম্ভব হলে আলাদা region/প্রদানকারী)। একটা “dead man’s switch” — এমন alert যা সবসময় fire করে, আর বাইরের একটা heartbeat সেবা সেটা নির্দিষ্ট সময় না পেলে on-call-কে জানায়। HA জোড়া Prometheus ও Alertmanager cluster। আর monitoring-এর নিজের metrics (scrape ব্যর্থতা, ingestion হার) আরেকটা ছোট স্বাধীন instance দেখে।' },
      ],
      takeaways: [
        'Whiteboard: object → property map, সার্ভার-কর্তৃত্বের property-LWW, text-এ CRDT, প্রতি বোর্ডে এক মালিক (lease + fencing), op log + snapshot, কার্সর সংরক্ষণহীন',
        'Email: inbound ও outbound আলাদা পথ, durable লেখার পরেই 250, SPF/DKIM/DMARC, সব কিছু user_id-তে partition, content-addressed blob, history log দিয়ে incremental sync',
        'TSDB: delta-of-delta + XOR compression (~১.৪ byte/sample), label inverted index, head block + WAL + immutable block, cardinality সীমা, dead man’s switch',
        'CI/CD: job DAG, pull-ভিত্তিক ephemeral runner, অবিশ্বস্ত কোডে secrets নয়, content-addressed cache, merge queue, একবার build বহুবার deploy, staged rollout কনফিগসহ সব কিছুর জন্য',
      ],
      quiz: [
        {
          q: 'Whiteboard-এ একজন একটা আকৃতির রং বদলাল আর আরেকজন একই সময়ে সেটা সরাল। Property-স্তরের LWW-তে ফল কী?',
          options: ['একটা পরিবর্তন হারাবে', 'দুটো পরিবর্তনই থাকবে — ভিন্ন property', 'দুজনকেই error', 'আকৃতি মুছে যাবে'],
          answer: 1,
          why: 'Conflict হয় শুধু একই object-এর একই property-তে। রং ও অবস্থান আলাদা property, তাই দুটোই প্রয়োগ হয়।',
        },
        {
          q: 'Sticky note-এর লেখায় দুজন একসাথে টাইপ করলে LWW কেন যথেষ্ট নয়?',
          options: ['LWW ধীর', 'পুরো text property-তে LWW হলে একজনের টাইপ করা সব লেখা হারাবে — অক্ষর-স্তরের merge (CRDT/OT) লাগে', 'Text সংরক্ষণ করা যায় না', 'কার্সর মিলবে না'],
          answer: 1,
          why: 'LWW পুরো মানকে একক ধরে; লেখায় দুজনের অবদানই রাখতে প্রতিটি অক্ষরকে আলাদা সত্তা হিসেবে মেলাতে হয়।',
        },
        {
          q: 'প্রাপকের ইমেইল সার্ভার `451` (সাময়িক ত্রুটি) ফেরত দিলে আমাদের outbound সার্ভারের কী করা উচিত?',
          options: ['সাথে সাথে প্রেরককে bounce', 'Exponential backoff-এ কয়েক দিন পর্যন্ত retry, তারপর ব্যর্থ হলে bounce', 'ইমেইল মুছে ফেলা', 'অন্য প্রাপকের কাছে পাঠানো'],
          answer: 1,
          why: '4xx সাময়িক — retry প্রত্যাশিত। 5xx হলে স্থায়ী ব্যর্থতা, তখন সাথে সাথে bounce।',
        },
        {
          q: '১০ কোটি series, ১৫ সেকেন্ড পরপর sample, ~১.৪ byte/sample। দৈনিক storage প্রায় কত?',
          options: ['~৮ GB', '~৮০ GB', '~৮১০ GB', '~৮ PB'],
          answer: 2,
          why: '১০ কোটি ÷ ১৫ ≈ ৬৭ লাখ sample/s × ১.৪ byte ≈ ৯.৪ MB/s × ৮৬,৪০০ ≈ ৮১০ GB।',
        },
        {
          q: 'Prometheus-এ counter metric gauge-এর চেয়ে কেন বেশি পছন্দনীয় (যেমন রিকোয়েস্ট সংখ্যা)?',
          options: ['কম জায়গা নেয়', 'একটা scrape হারালেও rate() সঠিক থাকে, আর reset সামলানো যায়', 'Counter কখনো শূন্য হয় না', 'Gauge সমর্থিত নয়'],
          answer: 1,
          why: 'Counter মোট সংখ্যা রাখে, তাই দুটো sample-এর পার্থক্য থেকে মাঝের সব ঘটনা ধরা পড়ে; gauge-এ মাঝের scrape হারালে তথ্যও হারায়।',
        },
        {
          q: 'CI-তে remote build cache-এর key কী হওয়া উচিত?',
          options: ['Branch-এর নাম', 'Commit-এর সময়', 'Build action-এর সব input (source, tool version, flag, dependency)-এর hash', 'র‍্যান্ডম UUID'],
          answer: 2,
          why: 'একই input = একই output হলে তবেই পুনর্ব্যবহার নিরাপদ; যেকোনো input বদলালে key বদলাবে।',
        },
        {
          q: 'CrowdStrike ২০২৪ ঘটনার মূল শিক্ষা কোনটা?',
          options: ['Windows ব্যবহার না করা', 'কনফিগ/content update-ও staged rollout ও canary-র মধ্য দিয়ে যাওয়া উচিত', 'Antivirus দরকার নেই', 'Update কখনো না দেওয়া'],
          answer: 1,
          why: 'Update প্রায় একসাথে সবার কাছে যাওয়ায় সমস্যা ধাপে ধাপে ধরা পড়ার সুযোগ ছিল না।',
        },
      ],
    },
    {
      id: 'practice-problems-8',
      after: 'practice-problems-3',
      title: 'প্র্যাকটিস সেট ৮: ১০ লাখের অনলাইন পরীক্ষা, Surge Pricing, QR পেমেন্ট, Stories',
      summary: 'বাংলাদেশি প্রেক্ষাপটের চারটি সমস্যা — ভর্তি পরীক্ষায় একই মুহূর্তে ১০ লাখ শিক্ষার্থী, রাইড শেয়ারিং-এর surge, দোকানে QR স্ক্যান করে পেমেন্ট আর ২৪ ঘণ্টার Stories',
      minutes: 60,
      tags: ['practice', 'interview', 'bangladesh', 'spike', 'payments', 'social'],
      stage: 'advanced',
      blocks: [
        { t: 'h', text: 'এই সেটে কী অনুশীলন হবে' },
        {
          t: 'p',
          text: 'শেষ সেটের চারটি সমস্যা আমাদের চেনা পরিবেশ থেকে। প্রথমটা সম্ভবত পুরো সিরিজের সবচেয়ে “বাংলাদেশি” সমস্যা: একটা ভর্তি পরীক্ষা যেখানে **ঘড়ির কাঁটা ধরে** ১০ লাখ মানুষ একসাথে ঢোকে, একসাথে প্রশ্ন চায়, একসাথে শেষ করে। বাকি তিনটি শেখায় **stream থেকে দাম নির্ধারণ** (surge), **interoperable পেমেন্ট flow** (QR), আর **ক্ষণস্থায়ী কনটেন্টের fan-out** (Stories)।\n\nআগের মতোই: প্রতিটি সমস্যায় ৪৫ মিনিট, তারপর হিন্ট, তারপর রূপরেখা।',
        },
        {
          t: 'note',
          kind: 'tip',
          title: 'পূর্বনির্ধারিত spike-এর সোনালি নিয়ম',
          text: 'যখন জানেন ঠিক কখন ঝড় আসবে (রাত ১২টার সেল, সকাল ১০টার পরীক্ষা, রেজাল্ট প্রকাশ), তখন তিনটা প্রশ্ন করুন: (১) কোন কাজ **আগে** করে রাখা যায় (pre-compute, pre-distribute)? (২) কোন কাজ **পরে** করা যায় (async, queue)? (৩) যা ঠিক সেই মুহূর্তেই করতে হয়, সেটাকে কত **ছোট** করা যায়?',
        },

        { t: 'h', text: 'সমস্যা ১: একসাথে ১০ লাখ শিক্ষার্থীর অনলাইন পরীক্ষা' },
        {
          t: 'p',
          text: 'ধরা যাক একটা বিশ্ববিদ্যালয় গুচ্ছের ভর্তি পরীক্ষা অনলাইনে হবে। সকাল ১০:০০-তে ১০ লাখ শিক্ষার্থী একসাথে পরীক্ষা শুরু করবে, ১ ঘণ্টায় ১০০টা MCQ (কিছু প্রশ্নে ছবি)। প্রশ্ন ১০:০০-এর আগে কেউ দেখতে পারবে না, কারো উত্তর হারানো যাবে না, নেট কেটে গেলে আবার ঢুকে বাকি সময় পাবে, আর নকল যতটা সম্ভব ঠেকাতে হবে। কোনো একজন শিক্ষার্থীর জন্যও সিস্টেম ধীর হলে সেটা অন্যায্য — আর খবরের শিরোনাম।',
        },
        {
          t: 'list',
          items: [
            'লগইন কখন খুলবে? সবাই ৯:৫৯-এ ঢুকলে কী হবে?',
            '১০ লাখ জনকে ঠিক ১০:০০-তে ২ MB-র প্রশ্নপত্র পাঠাতে কত bandwidth লাগবে?',
            'উত্তর কতক্ষণ পরপর সেভ হবে? ১১:০০-তে সবাই “Submit” চাপলে?',
            'টাইমার কার ঘড়িতে চলবে — শিক্ষার্থীর ফোনে নাকি সার্ভারে?',
            'একই শিক্ষার্থী দুটো ডিভাইস থেকে ঢুকলে? প্রশ্নের ক্রম কি সবার একই?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'হিসাব করুন: ১০ লাখ × ২ MB = ২ TB, এক মিনিটে পাঠাতে ~২৭০ Gbps। পরিবর্তে প্রশ্নপত্র **encrypt করে আগেই** (৯:৩০–৯:৫৫) CDN থেকে নামিয়ে রাখুন। ১০:০০-তে শুধু ছোট্ট **decryption key** দিন — কয়েক শো byte। “মুহূর্তের কাজ” ২ TB থেকে নেমে আসে ~১ GB-তে।' },
            { q: 'হিন্ট ২', a: 'শেষের “Submit” spike দরকারই নেই: প্রতিটি উত্তর বদলানোর সাথে সাথে (বা কয়েক সেকেন্ডে batch করে) সেভ হয়, আর সার্ভারে সংরক্ষিত **deadline** পার হলে সার্ভার নিজেই শেষ সেভ করা উত্তরগুলোকে চূড়ান্ত ধরে। টাইমার সার্ভারের deadline-ভিত্তিক; ফোন শুধু দেখায়।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** লগইন (রোল + রেজিস্ট্রেশন + OTP/পাসওয়ার্ড); ঠিক ১০:০০-তে প্রশ্ন উন্মুক্ত; প্রতি উত্তর autosave; disconnect হলে resume, বাকি সময়সহ; সার্ভারের ঘড়িতে deadline; প্রতি শিক্ষার্থীর জন্য প্রশ্ন ও অপশনের আলাদা ক্রম; একটাই সক্রিয় session; proctoring (webcam snapshot, tab পরিবর্তন লগ); পরীক্ষার পরে মূল্যায়ন ও ফল। NFR: উত্তর কখনো হারাবে না; সবার জন্য সমান সুযোগ (কেউ দেরিতে প্রশ্ন পাবে না); ৯৯.৯৯% availability **ওই এক ঘণ্টায়**।\n\n**Estimation (ধরা যাক):** লগইন ৯:৩০–৯:৫৫ খোলা, কিন্তু শেষ ৫ মিনিটে ৪০% → ৪ লাখ ÷ ৩০০ s ≈ **~১,৩০০ লগইন/s**, শেষ মিনিটে আরো বেশি (~৩,০০০/s)। প্রশ্নপত্র: ২ TB, কিন্তু ২৫ মিনিটে আগাম ডাউনলোডে ≈ ১.৩ GB/s ≈ ~১১ Gbps — CDN-এর জন্য স্বাভাবিক। Key: ১০ লাখ × ~৫০০ byte = ৫০০ MB এক মিনিটে — নগণ্য। উত্তর: ১০ লাখ × ১০০ উত্তর ÷ ৩,৬০০ s ≈ **~২৮ হাজার write/s** গড় (উত্তর বদলানো ধরলে ~৫০ হাজার); ১০ সেকেন্ডে batch করলে request কমে **~১ লাখ ÷ ১০ = ১০ হাজার req/s**। মোট উত্তর ডেটা: ১০ লাখ × ১০০ × ~২০ byte = ২ GB — ছোট। চ্যালেঞ্জ ডেটার আকার নয়, **সময়ের ঘনত্ব**।\n\n**API:** `POST /auth/login` → session token (একটাই সক্রিয়) · `GET /exams/{id}/paper` → CDN থেকে encrypted blob (signed URL) · `GET /exams/{id}/key` → ১০:০০-এর আগে `425 Too Early`, পরে `{key, server_time, deadline}` · `PUT /attempts/{id}/answers` `{answers:{q17: "C", q18: null}, client_seq}` → `{saved_seq, server_time}` · `GET /attempts/{id}/state` (resume: সেভ হওয়া উত্তর ও বাকি সময়) · `POST /attempts/{id}/events` (tab পরিবর্তন, fullscreen ছাড়া) · `POST /attempts/{id}/snapshots` (কম অগ্রাধিকার)।\n\n**Data model:** `students(roll, reg_no, name, center, device_binding)` · `attempts(attempt_id, roll, exam_id, shuffle_seed, started_at, deadline, status)` · `answers(attempt_id, question_id, option, client_seq, saved_at)` — Cassandra/DynamoDB-ধরনের store-এ partition key = attempt_id (একজনের সব উত্তর এক জায়গায়, শিক্ষার্থীদের মধ্যে সমানভাবে ছড়ানো)। প্রতি attempt-এর সর্বশেষ অবস্থা Redis-এ (resume দ্রুত)। Proctoring media S3-এ।\n\n**Architecture:** CDN (অ্যাপ, encrypted paper, ছবি) → LB → Auth Service (pre-warmed, autoscale আগেই বাড়ানো) → Exam API (stateless) → Answer ingest → Kafka (টেকসই buffer) → Answer store (Cassandra) + Redis (সর্বশেষ অবস্থা)। Key Service (একাধিক replica, ১০:০০-তে key উন্মুক্ত)। Proctoring upload → S3 → পরে ML/মানুষের পর্যালোচনা। পরীক্ষা শেষে Grading batch job।\n\n**Deep dive:** (১) **Pre-distribution + key release:** প্রশ্নপত্র AES দিয়ে encrypt, CDN-এ; ১০:০০-এর আগে শুধু ciphertext। Key একটাই হলে ১০:০০-এ ফাঁস হলেও ক্ষতি নেই, কারণ সবাই তখন পাচ্ছে। প্রশ্নের ক্রম শিক্ষার্থীভেদে আলাদা — `shuffle_seed` দিয়ে client-এ সাজানো। (২) **লগইন ঝড় ঠেকানো:** রোল নম্বর অনুযায়ী লগইন slot (৯:৩০–৯:৩৫ রোল ১–২ লাখ...), virtual waiting room, আর আগের দিন “ডিভাইস যাচাই” মহড়া — যাতে লগইন ছড়িয়ে যায়। (৩) **উত্তর কখনো হারাবে না:** প্রতিটি উত্তর প্রথমে ব্রাউজারের IndexedDB-তে, তারপর সার্ভারে; সার্ভার `saved_seq` ফেরত দেয়, client শুধু তার পরেরগুলো আবার পাঠায়। নেট কাটলেও শিক্ষার্থী উত্তর দিতে থাকে, ফিরলে sync। (৪) **টাইমার:** `deadline` সার্ভারে; client `server_time` দিয়ে নিজের ঘড়ির পার্থক্য হিসাব করে কাউন্টডাউন দেখায়। Deadline + ছোট grace (যেমন ৩০ s, network দেরির জন্য) পরে আসা উত্তর প্রত্যাখ্যাত। (৫) **শেষের spike নেই:** “Submit” বাটন ঐচ্ছিক; deadline-এ সার্ভারের job সব attempt চূড়ান্ত করে। (৬) **একটাই session:** নতুন লগইন হলে পুরনো token বাতিল ও audit লগ — দুই ডিভাইসে একসাথে পরীক্ষা বন্ধ। (৭) **Degradation:** চাপ বাড়লে webcam snapshot-এর হার কমানো বা সাময়িক বন্ধ — মূল পথ (উত্তর সেভ) সবসময় অগ্রাধিকার পায়।\n\n**Trade-off:** আগাম ডাউনলোড bandwidth সমস্যা মেটায়, কিন্তু encrypted প্রশ্নপত্র ১০:০০-এর আগেই সবার ডিভাইসে — key-র গোপনীয়তাই একমাত্র সুরক্ষা (তাই key সার্ভিস কঠোরভাবে সুরক্ষিত, শুধু সময় হলে)। কঠোর একক-session নকল কমায় কিন্তু সত্যিকার ডিভাইস বদলের (ফোনের চার্জ শেষ) সময় বাধা — audit-সহ অনুমতি। Proctoring নকল কমায় কিন্তু bandwidth ও গোপনীয়তার খরচ।\n\n**Failure handling:** (১) শিক্ষার্থীর নেট কাটল → local-এ উত্তর চলতে থাকে; সময় কিন্তু সার্ভারের deadline অনুযায়ী চলে — নথিভুক্ত বড় বিভ্রাটে (ISP/অঞ্চলভিত্তিক) নীতি অনুযায়ী অতিরিক্ত সময়। (২) একটা AZ বন্ধ → multi-AZ deployment, Kafka ও Cassandra replication ৩। (৩) Answer store ধীর → Kafka buffer নেয়, ack Kafka-তে লেখার পরেই; client-এও কপি আছে। (৪) ১০:০০-তে key সার্ভিসে সমস্যা → key একটা ছোট static ফাইল হিসেবে ঠিক ১০:০০-তে CDN-এও প্রকাশের ব্যাকআপ পথ; সবচেয়ে খারাপ হলে **সবার জন্য একসাথে** শুরু পেছানো — ন্যায্যতা বজায় রাখা। (৫) পরীক্ষার আগে পূর্ণ মাত্রার load test (১০ লাখ ভার্চুয়াল ইউজার), cloud capacity আগাম সংরক্ষণ, আর পরীক্ষার সময় deploy freeze।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'শিক্ষার্থীর ব্রাউজার/অ্যাপ', sub: 'IndexedDB-তে উত্তর, সার্ভার-সময়ের টাইমার', kind: 'client' }],
            [{ label: 'CDN', sub: 'অ্যাপ + encrypted প্রশ্নপত্র', kind: 'cdn' }, { label: 'Waiting room + LB', sub: 'slot অনুযায়ী লগইন', kind: 'lb' }],
            [{ label: 'Auth Service', sub: 'একক session', kind: 'service' }, { label: 'Key Service', sub: '১০:০০-তে key উন্মুক্ত', kind: 'service' }, { label: 'Exam / Answer API', sub: 'stateless', kind: 'service' }],
            [{ label: 'Kafka', sub: 'উত্তরের টেকসই buffer', kind: 'queue' }, { label: 'Redis', sub: 'resume অবস্থা', kind: 'cache' }, { label: 'Proctoring upload', sub: 'কম অগ্রাধিকার', kind: 'worker' }],
            [{ label: 'Cassandra', sub: 'answers (attempt_id)', kind: 'db' }, { label: 'S3', sub: 'snapshot, লগ', kind: 'storage' }, { label: 'Grading job', sub: 'deadline-এর পরে', kind: 'worker' }],
          ],
          caption: 'আমাদের ডিজাইন — ভারী কাজ আগে (প্রশ্নপত্র) ও পরে (grading, proctoring পর্যালোচনা); ১০:০০-তে শুধু key আর ছোট উত্তর-সেভ',
        },
        {
          t: 'scenario',
          title: 'সকাল ১০:০০ — দুই ডিজাইনের তুলনা',
          intro: 'ধরা যাক ১০ লাখ শিক্ষার্থী, প্রশ্নপত্র (ছবিসহ) ২ MB, উত্তর ১০০টা। ডিজাইন A: প্রশ্ন ১০:০০-তে সার্ভার থেকে, শেষে একসাথে Submit। ডিজাইন B: আগাম encrypted ডাউনলোড + ১০:০০-তে key, প্রতি ১০ সেকেন্ডে autosave, deadline-এ সার্ভারে চূড়ান্ত।',
          data: {
            head: ['মুহূর্ত', 'ডিজাইন A', 'ডিজাইন B'],
            rows: [
              ['৯:৩০–৯:৫৫', 'শুধু লগইন', 'লগইন + ২ TB ডাউনলোড ২৫ মিনিটে (~১১ Gbps, CDN)'],
              ['১০:০০:০০–১০:০১:০০', '২ TB এক মিনিটে (~২৭০ Gbps) — বহু শিক্ষার্থী কয়েক মিনিট দেরিতে প্রশ্ন পায়', '৫০০ MB key এক মিনিটে — সবাই প্রায় একসাথে'],
              ['১০:০১–১০:৫৯', 'হয়তো কিছুই সেভ হয় না (শেষে submit)', '~১০ হাজার req/s autosave — স্থির লোড'],
              ['১০:৫৯–১১:০০', '১০ লাখ submit এক মিনিটে (~১৭ হাজার/s, প্রতিটি ১০০ উত্তর) — timeout হলে সব উত্তর হারানোর ঝুঁকি', 'কোনো spike নেই — deadline-এ সার্ভার নিজেই চূড়ান্ত করে'],
              ['নেট কাটলে', 'Submit না হলে পুরো পরীক্ষা হারায়', 'IndexedDB-তে আছে, শেষ ১০ সেকেন্ড বাদে সার্ভারেও আছে'],
            ],
            caption: 'সংখ্যাগুলো আমাদের ধরে নেওয়া হিসাব',
          },
          steps: [
            'A-তে সবচেয়ে বড় কাজ (প্রশ্নপত্র পাঠানো) ঠিক সবচেয়ে ব্যস্ত মুহূর্তে — এটাই মূল ভুল।',
            'B-তে প্রশ্নপত্রের কাজ ২৫ মিনিটে ছড়িয়ে দেওয়া হয়েছে; মুহূর্তের কাজ শুধু key — ৪,০০০ গুণ ছোট।',
            'A-র শেষ মিনিটের submit spike সবচেয়ে ঝুঁকিপূর্ণ — ব্যর্থ হলে পুরো পরীক্ষার উত্তর হারায়।',
            'B-তে উত্তর ক্রমাগত সেভ হচ্ছে, তাই শেষ মুহূর্তে কিছুই করার নেই।',
          ],
          result: 'একই হার্ডওয়্যারে B ডিজাইন সম্ভব ও ন্যায্য, A প্রায় নিশ্চিতভাবে ভেঙে পড়বে। কাজের পরিমাণ এক, কিন্তু সময়ের বণ্টন ভিন্ন — আর spike-এ সময়ের বণ্টনই সব।',
        },

        { t: 'h', text: 'সমস্যা ২: রাইড শেয়ারিং-এর Surge Pricing' },
        {
          t: 'p',
          text: 'Pathao বা Uber-এর মতো অ্যাপে বৃষ্টি বা অফিস ছুটির সময় কোনো এলাকায় চাহিদা হঠাৎ বেড়ে যায়, ড্রাইভার কম। ডিজাইন করুন একটা surge pricing ব্যবস্থা যেটা প্রতি এলাকায় প্রতি মিনিটে একটা দামের গুণক (যেমন ১.৪x) হিসাব করবে, যাত্রী কোট দেখার সময় সেই দাম পাবে এবং কয়েক মিনিট সেটা নিশ্চিত থাকবে, আর ড্রাইভারদের অ্যাপে heatmap দেখাবে কোথায় চাহিদা বেশি।',
        },
        {
          t: 'list',
          items: [
            '“এলাকা” কত বড়? রাস্তার এপার-ওপারে দাম কি খুব আলাদা হতে পারে?',
            'চাহিদা কীভাবে মাপবেন — শুধু রাইড রিকোয়েস্ট, নাকি অ্যাপ খুলে দাম দেখে চলে যাওয়াও?',
            'গুণক কত ঘন ঘন বদলাবে? ১.০ → ২.০ → ১.০ লাফালাফি হলে?',
            'সরকারি বা কোম্পানির নীতিতে সর্বোচ্চ সীমা আছে কি?',
            'Surge হিসাবের সিস্টেম বন্ধ বা পিছিয়ে গেলে যাত্রী কী দাম দেখবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'শহরকে সমান আকারের **hexagon** সেলে ভাগ করুন (H3-এর মতো, প্রতিটি ~০.৫–১ বর্গ কিমি)। প্রতিটি সেলে প্রতি মিনিটে দুটো সংখ্যা: **demand** (শেষ কয়েক মিনিটে রিকোয়েস্ট + দাম দেখা) আর **supply** (এখন খালি ড্রাইভার + শিগগির খালি হবে এমন)। এগুলো Kafka-র ইভেন্ট থেকে stream processing-এ window aggregation।' },
            { q: 'হিন্ট ২', a: 'কাঁচা অনুপাত থেকে সরাসরি দাম বসালে দাম লাফাবে। **Smoothing** লাগবে — সময়ে (আগের মানের সাথে ওজনযুক্ত গড়, বদলের হারে সীমা) আর স্থানে (পাশের hexagon-গুলোর সাথে মিলিয়ে)। আর যাত্রীকে দেওয়া কোট একটা **signed quote** — মেয়াদ পর্যন্ত সেই দাম, পরে surge বদলালেও।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** প্রতি সেলে প্রতি ১–২ মিনিটে গুণক; কোটে গুণক প্রয়োগ ও ৫ মিনিট lock; ড্রাইভার heatmap; সর্বোচ্চ সীমা ও নীতি (দুর্যোগে surge বন্ধ); পরীক্ষার জন্য A/B; ইতিহাস সংরক্ষণ (বিশ্লেষণ ও নিয়ন্ত্রকের প্রশ্নের জন্য)। NFR: কোট p99 < ১০০ ms; surge মান সর্বোচ্চ ২–৩ মিনিট পুরনো; surge ব্যবস্থা ব্যর্থ হলেও রাইড চালু।\n\n**Estimation (ধরা যাক):** ঢাকা ~৩০০ বর্গ কিমি → ~০.৭ বর্গ কিমি সেলে **~৪৫০ সেল**; সারা দেশে সক্রিয় সেল কয়েক হাজার। ইভেন্ট: ড্রাইভার লোকেশন ১.২৫ লাখ/s (সেট ১ অনুযায়ী), কোট/অ্যাপ খোলা peak ~৫,০০০/s, রিকোয়েস্ট ~৫০০/s। হিসাব: প্রতি মিনিটে কয়েক হাজার সেলের গুণক — CPU-তে তুচ্ছ; চ্যালেঞ্জ হলো সঠিক ও সময়মতো stream aggregation আর স্থিতিশীলতা। কোট পড়া: ৫,০০০/s Redis-এ — সহজ।\n\n**API:** `POST /quotes` `{pickup, dropoff, vehicle_type}` → `{quote_id, fare, base_fare, surge_multiplier, expires_at, signature}` · `POST /rides` `{quote_id, signature}` · `GET /driver/heatmap?bbox=` → `[{cell, level}]` · admin: `POST /surge/policies` (সীমা, বন্ধ এলাকা)।\n\n**Data model:** `surge:{city}` Redis hash: `cell_id → {multiplier, computed_at, version}` · `quotes` — signed token (HMAC: rider, route, fare, expiry) তাই ride তৈরিতে lookup লাগে না; কপি DB-তে বিরোধ নিষ্পত্তির জন্য · `surge_history(cell, minute, demand, supply, raw_ratio, multiplier)` warehouse-এ।\n\n**Architecture:** Rider অ্যাপ (কোট, রিকোয়েস্ট) ও Driver অ্যাপ (লোকেশন, স্ট্যাটাস) → ইভেন্ট Kafka-তে → **Stream processor** (Flink-ধরনের; প্রতি সেলে sliding window: demand ৫ মিনিট, supply বর্তমান) → **Surge calculator** (অনুপাত → curve → smoothing → নীতি ও সীমা) → Redis surge map + Kafka `surge_updates` → Pricing Service (কোট) ও Heatmap Service (ড্রাইভার)।\n\n**Deep dive:** (১) **সংকেত:** demand = রিকোয়েস্ট + দাম দেখে না-নেওয়া (unfulfilled ও price-check), supply = খালি ড্রাইভার + ৫ মিনিটে ট্রিপ শেষ হবে এমন। (২) **Curve:** অনুপাত ≤ ১ → ১.০x; ১–২ → ধীরে বাড়ে; তার বেশি → দ্রুত, কিন্তু সর্বোচ্চ সীমায় থামে (যেমন ২.৫x)। (৩) **সময়ে smoothing:** `new = 0.7 × old + 0.3 × target`, আর এক মিনিটে সর্বোচ্চ ±০.২ বদল — লাফালাফি বন্ধ। (৪) **স্থানে smoothing:** পাশের ৬টা hexagon-এর সাথে ওজনযুক্ত গড়, যাতে রাস্তা পার হলেই দাম দ্বিগুণ না হয় (এবং যাত্রী একটু হেঁটে “gaming” না করে)। (৫) **Feedback loop:** surge → ড্রাইভার এলাকায় আসে → supply বাড়ে → surge কমে → ড্রাইভার চলে যায় → আবার surge: smoothing ও পূর্বাভাস (ML দিয়ে ১৫ মিনিট আগের চাহিদা অনুমান) এই দোলন কমায়। (৬) **অপব্যবহার:** ড্রাইভারদের দলবেঁধে অফলাইন হয়ে কৃত্রিম surge তৈরির ঘটনা বিভিন্ন দেশে খবরে এসেছে — supply-তে “সম্প্রতি অফলাইন হওয়া” ড্রাইভারও বিবেচনা ও অস্বাভাবিক pattern শনাক্ত।\n\n**Trade-off:** ছোট সেল = নির্ভুল কিন্তু ডেটা কম বলে noisy; বড় সেল = স্থির কিন্তু অন্যায্য (এক প্রান্তে বৃষ্টি, অন্য প্রান্তে না)। ঘন আপডেট = তাজা, কিন্তু অস্থির ও বিভ্রান্তিকর। কোট lock যাত্রীর আস্থা দেয়, কিন্তু lock-এর মধ্যে surge বাড়লে কোম্পানি কম আয় করে — মেয়াদ ছোট রাখা।\n\n**Failure handling:** (১) Stream processor পিছিয়ে গেছে → surge মানে `computed_at` থাকে; ৩ মিনিটের বেশি পুরনো হলে Pricing Service গুণককে ধীরে ধীরে ১.০-এর দিকে নামায় (যাত্রীর পক্ষে নিরাপদ পথে fail), কখনো পুরনো উঁচু surge অনির্দিষ্টকাল নয়। (২) Redis বন্ধ → Pricing Service-এর local cache-এ শেষ surge map (TTL সহ), তারপর ১.০x। (৩) Surge calculator-এর বাগে হঠাৎ ৫x → নীতিগত সর্বোচ্চ সীমা কোডে হার্ড-কোডেড, আর অস্বাভাবিক বৃদ্ধিতে alert ও kill switch। (৪) দুর্যোগ বা জরুরি অবস্থা → নীতি দিয়ে এলাকাভিত্তিক surge বন্ধ। (৫) Quote token জাল করার চেষ্টা → HMAC সই যাচাই, মেয়াদ চেক।',
            },
          ],
        },
        {
          t: 'flow',
          steps: [
            { label: 'Rider ও Driver ইভেন্ট', sub: 'রিকোয়েস্ট, লোকেশন, স্ট্যাটাস', kind: 'client' },
            { label: 'Kafka', kind: 'queue' },
            { label: 'Stream processor', sub: 'H3 সেলে window count', kind: 'worker' },
            { label: 'Surge calculator', sub: 'curve, smoothing, সীমা', kind: 'service' },
            { label: 'Redis surge map', sub: 'computed_at সহ', kind: 'cache' },
            { label: 'Pricing / Quote', sub: 'signed quote, ৫ মিনিট lock', kind: 'service' },
          ],
          caption: 'Surge pipeline — প্রতি মিনিটে একবার; কোট দেওয়ার পথে শুধু Redis থেকে একটা read',
        },

        { t: 'h', text: 'সমস্যা ৩: দোকানে QR কোড স্ক্যান করে পেমেন্ট' },
        {
          t: 'p',
          text: 'চায়ের দোকান থেকে সুপারশপ — সবখানে একটা QR স্টিকার বা POS-এর স্ক্রিনে QR। গ্রাহক যেকোনো wallet বা ব্যাংকের অ্যাপে স্ক্যান করে (interoperable, বাংলাদেশ ব্যাংকের Bangla QR-এর মতো ধারণা), দোকানের নাম দেখে, টাকার অঙ্ক দেয় বা দেখে, PIN দিয়ে নিশ্চিত করে। দোকানদার সাথে সাথে অ্যাপে বা একটা ছোট “sound box” যন্ত্রে শোনে “৫০০ টাকা পেয়েছেন”, আর দিন শেষে টাকা তার ব্যাংক অ্যাকাউন্টে settle হয়।',
        },
        {
          t: 'list',
          items: [
            'Static QR (ছাপানো, অঙ্ক নেই) আর dynamic QR (POS-এ প্রতিটি বিলের জন্য নতুন, অঙ্কসহ) — দুটোই লাগবে?',
            'QR-এর ভেতরে কী তথ্য থাকবে? কেউ নিজের QR দোকানের QR-এর উপর সেঁটে দিলে?',
            'গ্রাহকের wallet আর দোকানের provider আলাদা হলে টাকা কীভাবে যাবে?',
            'Network কেটে গেলে গ্রাহক জানে না টাকা কেটেছে কিনা — আবার দেবে?',
            'দোকানদারের ফোনে ইন্টারনেট নেই — তবু কীভাবে জানবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'QR শুধু একটা **ঠিকানা**, টাকা নয়। এর ভেতরে মানক format-এ (EMVCo-র merchant-presented QR-এর মতো TLV: merchant account, merchant category, currency, দেশ, নাম, শহর, CRC) তথ্য থাকে। আসল নিরাপত্তা: অ্যাপ QR থেকে merchant id নিয়ে **সার্ভার থেকে যাচাই করা নাম ও লোগো** দেখায় — গ্রাহক নিশ্চিত করে কাকে দিচ্ছে। CRC শুধু স্ক্যান-ত্রুটি ধরে, জালিয়াতি নয়।' },
            { q: 'হিন্ট ২', a: 'পেমেন্টের মূল অংশ সেট ৬-এর ledger: গ্রাহক debit, মার্চেন্ট credit, ফি। Interoperable হলে মাঝখানে একটা **switch** — গ্রাহকের provider (issuer) থেকে মার্চেন্টের provider (acquirer)-এ বার্তা, দিন শেষে net settlement। Timeout-এ অবস্থা অজানা হলে **inquiry → না পেলে reversal** — নতুন করে টাকা চাওয়া নয়।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** static ও dynamic QR তৈরি; স্ক্যান → মার্চেন্ট যাচাই ও প্রদর্শন; পেমেন্ট (PIN/biometric); মার্চেন্টকে তাৎক্ষণিক বিজ্ঞপ্তি (অ্যাপ, sound box, SMS fallback); interoperable routing; refund; দৈনিক settlement; মার্চেন্টের লেনদেন রিপোর্ট। NFR: exactly-once প্রভাব (একবারই কাটবে); পেমেন্ট p99 < ২ s end-to-end; ledger strongly consistent; বিজ্ঞপ্তি ৫ সেকেন্ডের মধ্যে।\n\n**Estimation (ধরা যাক):** ২০ লাখ মার্চেন্ট; দিনে ১ কোটি QR পেমেন্ট → ~১১৫ TPS গড়, সন্ধ্যা ও ঈদের আগে **~১,২০০ TPS** peak। প্রতিটি পেমেন্টে একটা ledger entry (৩ posting), একটা বিজ্ঞপ্তি। QR payload ~১০০–৩০০ byte। Sound box: ধরা যাক ৫ লাখ যন্ত্র সবসময় সংযুক্ত (MQTT) — ৫ লাখ persistent connection, কিন্তু মেসেজ কম (প্রতি পেমেন্টে একটা)।\n\n**API:** `POST /qr/resolve` `{payload}` → `{merchant_id, display_name, logo_url, verified, amount?, order_ref?, expires_at?}` · `POST /payments` `{merchant_id, amount, qr_ref, idempotency_key, auth_token}` → `{txn_id, status: success|pending|failed}` · `GET /payments/{idempotency_key}` (অজানা অবস্থায় স্ট্যাটাস) · মার্চেন্ট: `POST /merchant/qr/dynamic` `{amount, order_ref}` → `{qr_payload, expires_at}` · `GET /merchant/transactions?date=` · `POST /merchant/refunds` · sound box: MQTT topic `merchant/{id}/payments`।\n\n**Data model:** `merchants(id, display_name, mcc, city, acquirer_id, settlement_account, risk_tier, status)` · `qr_codes(id, merchant_id, type, amount, order_ref, expires_at, status)` — dynamic QR single-use · `payments(txn_id, idempotency_key UNIQUE, payer_id, merchant_id, amount, qr_id, status, switch_ref, created_at)` → ledger-এ entry (সেট ৬)। `settlement_batches(date, acquirer, net_amount, status)`।\n\n**Architecture:** গ্রাহক অ্যাপ → API gateway → **QR Resolve** (TLV parse, CRC, merchant lookup; অন্য network-এর QR হলে switch-এর directory থেকে) → **Payment Service** (idempotency, risk/fraud check — সেট ৬) → **Ledger** → outbox → (ক) Merchant Notification (push, MQTT sound box, SMS fallback); (খ) Interoperable হলে **National switch adapter** → acquirer; (গ) Settlement batch → ব্যাংক।\n\n**Deep dive:** (১) **Static বনাম dynamic:** static-এ গ্রাহক অঙ্ক লেখে — ভুল অঙ্ক ও প্রতারণার ঝুঁকি, কিন্তু কোনো যন্ত্র লাগে না; dynamic-এ অঙ্ক ও order_ref QR-এ, মেয়াদ ২–৫ মিনিট, একবার ব্যবহারযোগ্য — POS-এর বিল স্বয়ংক্রিয় মিলে যায়। (২) **QR জালিয়াতি:** দোকানের স্টিকারের উপর প্রতারকের QR — প্রতিরক্ষা: অ্যাপে যাচাই করা নাম ও লোগো বড় করে, নতুন/সন্দেহজনক মার্চেন্টে সতর্কতা, মার্চেন্টের অ্যাপে প্রতিটি পেমেন্টের তাৎক্ষণিক নিশ্চিতকরণ (পেমেন্ট না এলে দোকানদার সাথে সাথে বোঝে), ঐচ্ছিকভাবে সই করা QR। (৩) **Interoperability:** switch কার্ড network-এর মতো — issuer ও acquirer-এর মধ্যে বার্তা রুট করে, প্রতিটি লেনদেনে switch reference; দিনের শেষে প্রতিটি অংশগ্রহণকারীর net অবস্থান হিসাব করে settlement। (৪) **অজানা অবস্থা:** Payment Service switch-এ timeout পেলে লেনদেন `pending`; নির্দিষ্ট সময় পর inquiry বার্তা; switch “পাওয়া যায়নি” বললে reversal, “সফল” বললে সফল। গ্রাহককে “প্রক্রিয়াধীন” দেখানো এবং অ্যাপে স্ট্যাটাস — **কখনো আবার পেমেন্ট করতে বলা নয়** যতক্ষণ অবস্থা অজানা। (৫) **Sound box:** ছোট IoT যন্ত্র, mobile data-তে MQTT persistent connection, QoS ১ (at-least-once) ও txn_id দিয়ে duplicate বাদ; সংযোগ ফিরলে জমে থাকা বার্তা। (৬) **Hot merchant:** ঈদের আগে বড় সুপারশপ — ledger-এ sub-account ভাগ (সেট ৬)।\n\n**Trade-off:** Static QR সস্তা ও সর্বত্র, কিন্তু অঙ্ক ভুল ও জালিয়াতির ঝুঁকি; dynamic নির্ভুল কিন্তু যন্ত্র লাগে। Push বিজ্ঞপ্তি সস্তা কিন্তু নিশ্চিত নয়; SMS নির্ভরযোগ্য কিন্তু ব্যয়বহুল — শুধু fallback। Interoperability গ্রাহকের সুবিধা বাড়ায় কিন্তু প্রতিটি লেনদেনে বাইরের একটা নির্ভরতা (switch) ও অবস্থা অজানার জটিলতা যোগ করে।\n\n**Failure handling:** (১) গ্রাহকের নেট কাটল পেমেন্টের পরে → অ্যাপ ফিরে একই idempotency key দিয়ে স্ট্যাটাস চায়; retry হলেও দ্বিতীয় কাটা নয়। (২) Switch timeout → pending → inquiry → সফল বা reversal; সব ধাপ idempotent ও লগ করা। (৩) Ledger বা DB বন্ধ → পেমেন্ট দ্রুত প্রত্যাখ্যান (fail-closed), পরিষ্কার বার্তা — অর্ধেক অবস্থা নয়। (৪) বিজ্ঞপ্তি হারাল → মার্চেন্ট অ্যাপ খুললে সর্বশেষ লেনদেন sync; sound box reconnect-এ শেষ seq থেকে; ৩০ সেকেন্ডে ack না এলে SMS। (৫) Settlement batch ব্যর্থ → batch id দিয়ে idempotent retry; ব্যাংকের ফাইলের সাথে reconciliation, অমিল exception queue-তে।',
            },
          ],
        },
        {
          t: 'code',
          lang: 'text',
          code: 'EMV-style merchant-presented QR (TLV = Tag, Length, Value) - illustrative only\n\n00 02 01                      Payload format indicator\n01 02 12                      Point of initiation: 11 = static, 12 = dynamic\n26 xx [ 00 .. provider id ]   Merchant account info (provider + merchant id)\n      [ 01 .. MRC123456  ]\n52 04 5411                    Merchant category code (grocery)\n53 03 050                     Currency (050 = BDT)\n54 06 500.00                  Amount (dynamic QR only)\n58 02 BD                      Country\n59 0E RAHIM STORE BD          Merchant name\n60 05 DHAKA                   City\n62 xx [ 01 .. INV-88231 ]     Additional data (bill / order reference)\n63 04 A13F                    CRC (detects scan errors, NOT forgery)',
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'গ্রাহকের wallet / ব্যাংক অ্যাপ', kind: 'client' }, { label: 'মার্চেন্ট POS / স্টিকার', sub: 'dynamic / static QR', kind: 'client' }],
            [{ label: 'API Gateway', kind: 'gateway' }],
            [{ label: 'QR Resolve', sub: 'TLV, merchant যাচাই', kind: 'service' }, { label: 'Payment Service', sub: 'idempotency, অবস্থা', kind: 'service' }, { label: 'Risk / Fraud', sub: 'সেট ৬', kind: 'service' }],
            [{ label: 'Ledger', sub: 'double-entry', kind: 'db' }, { label: 'Outbox → Kafka', kind: 'queue' }, { label: 'Switch adapter', sub: 'interoperable রুট', kind: 'other' }],
            [{ label: 'Merchant Notification', sub: 'push, MQTT sound box, SMS', kind: 'worker' }, { label: 'Settlement batch', sub: 'দিন শেষে ব্যাংকে', kind: 'worker' }],
          ],
          caption: 'আমাদের ডিজাইন — QR শুধু ঠিকানা; সত্যের উৎস ledger, আর অজানা অবস্থায় inquiry/reversal',
        },

        { t: 'h', text: 'সমস্যা ৪: Social Media “Stories” ফিচার' },
        {
          t: 'p',
          text: 'Facebook/Instagram-এর মতো Stories ডিজাইন করুন: ইউজার ছবি বা ছোট ভিডিও পোস্ট করে যা ২৪ ঘণ্টা পর অদৃশ্য হয়। অ্যাপের উপরে একটা “tray” — যাদের ফলো করেন তাদের নতুন story, না-দেখা আগে। ট্যাপ করলে সাথে সাথে চলে, পরেরটা আগেই লোড। লেখক দেখতে পারে কে কে দেখেছে। প্রতিক্রিয়া ও রিপ্লাই মেসেজে যায়। “Close friends” শুধু নির্দিষ্ট তালিকার জন্য।',
        },
        {
          t: 'list',
          items: [
            'দিনে কত story পোস্ট হয়, কত view?',
            'Tray বানাতে প্রতিবার ৫০০ followee-র story খুঁজবেন, নাকি আগে থেকে তৈরি রাখবেন?',
            '১ কোটি follower-এর একজন তারকা story দিলে?',
            '২৪ ঘণ্টা পর মোছা — কে মুছবে, আর মোছা ব্যর্থ হলে?',
            '“Seen by” তালিকা ১ কোটি view-এর story-তে কীভাবে?',
          ],
        },
        {
          t: 'qa',
          items: [
            { q: 'হিন্ট ১', a: 'News feed (লেভেল ৭–৮)-এর hybrid fan-out এখানেও খাটে, কিন্তু সহজ রূপে: পুরো story নয়, শুধু “এই লেখকের সক্রিয় story আছে, সর্বশেষ সময় X” — একটা ছোট entry follower-দের tray inbox-এ (Redis sorted set, TTL ২৪ ঘণ্টা)। তারকাদের জন্য fan-out নয়, পড়ার সময় pull।' },
            { q: 'হিন্ট ২', a: 'মেয়াদ শেষে মোছা কখনো একটা job-এর উপর নির্ভর করবেন না: প্রতিটি story-তে `expires_at`, আর **পড়ার পথে** সবসময় ফিল্টার। Storage-এ TTL (Cassandra row TTL, object storage lifecycle rule) পরে জায়গা খালি করে। View ইভেন্ট client-এ batch করে পাঠান।' },
            {
              q: 'সমাধানের রূপরেখা',
              a: '**Requirements:** ছবি/ভিডিও story পোস্ট (লেখা, স্টিকার overlay); ২৪ ঘণ্টা দৃশ্যমান; tray (না-দেখা আগে, ঘনিষ্ঠতা অনুযায়ী); দ্রুত দেখা (prefetch); viewer তালিকা ও সংখ্যা; প্রতিক্রিয়া/রিপ্লাই → DM; audience (সবাই / close friends); highlights/archive (লেখকের জন্য স্থায়ী)। NFR: tray লোড p99 < ২০০ ms; story শুরু < ৫০০ ms; মেয়াদোত্তীর্ণ story কখনো দেখানো যাবে না; view গণনায় সামান্য দেরি চলে।\n\n**Estimation (ধরা যাক):** ৫ কোটি DAU, ২০% প্রতিদিন গড়ে ২টা story → **২ কোটি story/দিন** ≈ ২৩০/s, peak ~১,০০০/s। Media গড় ~২ MB (ছবি ছোট, ১৫ s ভিডিও বড়) → দিনে ~৪০ TB আপলোড, rendition মিলিয়ে ~৮০ TB; ২৪–৪৮ ঘণ্টা পর গরম storage থেকে সরে, তাই সক্রিয় গরম ডেটা মাত্র **~১৫০–২০০ TB**। View: প্রতি DAU ৩০টা → **১৫০ কোটি view/দিন** ≈ ১৭ হাজার/s, peak ~৬০ হাজার/s — প্রতিটি view একটা write (seen by)। Egress: ১৫০ কোটি × ~১.৫ MB ≈ দিনে **~২ PB** — CDN ছাড়া অসম্ভব।\n\n**API:** `POST /stories/uploads` → presigned URL · `POST /stories` `{media_key, overlays, audience}` → `{story_id}` · `GET /stories/tray` → `[{author, has_unseen, latest_at, preview_url}]` · `GET /users/{id}/stories` → `[{story_id, media_urls (signed, CDN), created_at, expires_at}]` · `POST /stories/views` `{views:[{story_id, ts}]}` (batch) · `GET /stories/{id}/viewers?cursor=` · `POST /stories/{id}/reactions`।\n\n**Data model:** `stories(author_id, story_id, media_keys, audience, created_at, expires_at)` — Cassandra-তে partition = author_id, row TTL ~৪৮ ঘণ্টা (archive আলাদা টেবিলে, TTL ছাড়া) · `tray:{user_id}` Redis sorted set: member = author_id, score = latest story সময়, প্রতিটি member-এর মেয়াদ নিয়ন্ত্রণে নিয়মিত ছাঁটাই · `seen:{viewer_id}` → author_id → শেষ দেখা story-র সময় (না-দেখা রিং-এর জন্য) · `story_views(story_id, viewer_id, ts)` partition = story_id, TTL · `story_view_count(story_id)` counter।\n\n**Architecture:** আপলোড: client → presigned URL → object storage → Media pipeline (resize, transcode কয়েকটা মানে, thumbnail) → Story Service “ready” চিহ্নিত → Fan-out worker (সাধারণ লেখক: follower-দের tray-তে entry; তারকা: শুধু “celebrity active” তালিকায়)। পড়া: Tray Service = নিজের tray inbox + ফলো করা তারকাদের সক্রিয় story (pull) → মেয়াদ ও audience ফিল্টার → র‍্যাঙ্ক → client। দেখা: CDN (signed URL), client পরের ২–৩টা prefetch। View: client batch → Kafka → view store + counter + লেখকের notification।\n\n**Deep dive:** (১) **Hybrid fan-out:** ১০ হাজারের কম follower → fan-out on write (ছোট entry, Redis-এ); বেশি → pull, কারণ ১ কোটি entry লেখা অপচয় এবং অনেক follower আজ অ্যাপই খুলবে না। (২) **Tray র‍্যাঙ্কিং:** না-দেখা আগে, তারপর ঘনিষ্ঠতা (কার সাথে কথা হয়, কার story আগে দেখা হয়)। (৩) **মেয়াদ:** পড়ার পথে `expires_at > now` সবসময় চেক (lazy) — job ব্যর্থ হলেও মেয়াদোত্তীর্ণ story দেখায় না; storage TTL ও lifecycle rule পরে মুছে দেয়; CDN-এর signed URL-এর মেয়াদও ২৪ ঘণ্টার মধ্যে। (৪) **Prefetch ও data সাশ্রয়:** Wi-Fi-তে পরের কয়েকটা ভিডিও আগাম, mobile data-তে শুধু পরেরটার প্রথম অংশ; নেটওয়ার্কের গতি অনুযায়ী মান (বাংলাদেশের অনেক ইউজারের মোবাইল নেটওয়ার্কে এটা জরুরি)। (৫) **Viewer তালিকা:** ছোট account-এ পূর্ণ তালিকা; বিশাল account-এ তালিকা পাতায় পাতায় ও সংখ্যা কিছুটা দেরিতে (counter batch-এ আপডেট)। (৬) **Close friends ও block:** audience চেক পড়ার সময় (লেখকের তালিকা cache-এ) — fan-out-এর সময় শুধু নয়, কারণ তালিকা মাঝে বদলাতে পারে।\n\n**Trade-off:** Fan-out on write = tray পড়া দ্রুত, কিন্তু লেখার খরচ follower সংখ্যার সমান; on read = লেখা সস্তা, পড়া ধীর — hybrid দুটোর ভারসাম্য। নির্ভুল view সংখ্যা (প্রতি view row) বনাম আনুমানিক (HyperLogLog) — “কে দেখেছে” দেখাতে হয় বলে row লাগে, কিন্তু খুব বড় account-এ শুধু সংখ্যার জন্য আনুমানিকও চলে। ২৪ ঘণ্টা পরে মোছা storage বাঁচায়, কিন্তু archive/highlight-এর জন্য আলাদা ঠান্ডা কপি।\n\n**Failure handling:** (১) Media pipeline পিছিয়ে → লেখকের কাছে “পোস্ট হচ্ছে…”, story ready না হলে fan-out নয়; ব্যর্থ হলে retry, তারপর লেখককে জানানো। (২) Fan-out worker পিছিয়ে → tray পড়ার সময় ঘনিষ্ঠ কয়েকজন followee-র সক্রিয় story সরাসরি চেক করে মেরামত (read repair)। (৩) CDN সমস্যা → multi-CDN, client-এ বিকল্প host। (৪) View ইভেন্ট হারাল বা duplicate → (story_id, viewer_id) দিয়ে dedupe, সামান্য হারানো গ্রহণযোগ্য। (৫) মেয়াদ-মোছা job বন্ধ → পড়ার পথের ফিল্টার রক্ষা করে; storage খরচ বাড়লে alert।',
            },
          ],
        },
        {
          t: 'arch',
          tiers: [
            [{ label: 'মোবাইল অ্যাপ', sub: 'prefetch, view batch', kind: 'client' }],
            [{ label: 'CDN', sub: 'signed URL, ≤২৪ ঘণ্টা', kind: 'cdn' }, { label: 'API Gateway', kind: 'gateway' }],
            [{ label: 'Story Service', kind: 'service' }, { label: 'Tray Service', sub: 'inbox + তারকা pull + র‍্যাঙ্ক', kind: 'service' }, { label: 'Media pipeline', sub: 'transcode, thumbnail', kind: 'worker' }],
            [{ label: 'Fan-out worker', sub: 'শুধু ছোট entry', kind: 'worker' }, { label: 'Redis', sub: 'tray inbox, seen', kind: 'cache' }, { label: 'Kafka', sub: 'view ইভেন্ট', kind: 'queue' }],
            [{ label: 'Cassandra', sub: 'stories, views (TTL)', kind: 'db' }, { label: 'Object storage', sub: 'lifecycle rule', kind: 'storage' }],
          ],
          caption: 'আমাদের ডিজাইন — fan-out-এ পুরো story নয়, শুধু “নতুন আছে” সংকেত; মেয়াদ সবসময় পড়ার পথে যাচাই',
        },

        {
          t: 'when',
          title: 'কখন “আগে করে রাখা” (pre-compute / pre-distribute) কৌশল নেবেন',
          use: [
            { s: 'নির্দিষ্ট মুহূর্তে বিশাল একই কনটেন্ট সবার দরকার (পরীক্ষার প্রশ্নপত্র, সেলের পেজ, রেজাল্ট)', why: 'ভারী অংশ আগে CDN/ডিভাইসে, মুহূর্তে শুধু ছোট “চাবি” বা সংকেত — spike হাজার গুণ ছোট হয়।' },
            { s: 'পড়া অনেক বেশি, লেখা কম ও পূর্বানুমেয় (Stories tray, news feed)', why: 'লেখার সময় একবার কাজ করে পড়ার সময় হাজারবার বাঁচানো যায়।' },
            { s: 'হিসাব ভারী কিন্তু ফল কিছুক্ষণ বৈধ থাকে (surge গুণক প্রতি মিনিটে)', why: 'Stream-এ পর্যায়ক্রমে হিসাব করে রাখলে কোট দেওয়ার পথে শুধু একটা read।' },
            { s: 'Fraud বা recommendation-এর feature', why: 'লেনদেনের পথে latency বাজেট ছোট; আগের হিসাব online store থেকে পড়া।' },
          ],
          avoid: [
            { s: 'ফল খুব দ্রুত বদলায় এবং প্রতিটি অনুরোধ আলাদা (ব্যক্তিগত সার্চ query)', why: 'আগে হিসাব করা ফল প্রায় কখনো আবার ব্যবহার হয় না — অপচয়।' },
            { s: 'কনটেন্ট গোপন এবং আগাম বিতরণ সুরক্ষিত করার উপায় নেই', why: 'Encryption ও key ব্যবস্থাপনা ছাড়া আগাম পাঠানো মানে আগাম ফাঁস।' },
            { s: 'বেশিরভাগ গ্রাহক ফল কখনো চাইবে না (তারকার ১ কোটি follower-এর tray)', why: 'নিষ্ক্রিয় ইউজারদের জন্য কাজ ও storage অপচয় — pull ভালো।' },
            { s: 'আগে করা কাজ ভুল হলে ফেরানো কঠিন (ভুল প্রশ্নপত্র ইতিমধ্যে লাখো ডিভাইসে)', why: 'সংশোধনের পরিকল্পনা (version, নতুন key) না থাকলে আগাম বিতরণ ঝুঁকিপূর্ণ।' },
          ],
        },
        {
          t: 'decide',
          title: 'পরীক্ষার উত্তর কোথায় সংরক্ষণ করবেন?',
          situation: '১০ লাখ শিক্ষার্থীর অনলাইন পরীক্ষায় ১ ঘণ্টায় গড়ে ~৫০ হাজার উত্তর-write/s (batch করলে ~১০ হাজার req/s), মোট ডেটা মাত্র ~২ GB। শর্ত: কোনো উত্তর হারাবে না, যেকোনো AZ বন্ধ হলেও চলবে, resume-এ সর্বশেষ অবস্থা দ্রুত পড়া। কোনটা?',
          options: [
            { label: 'একটা MySQL primary, অন্য AZ-এ async replica', ok: false, why: 'Primary-র AZ বন্ধ হলে async replica-তে শেষ কয়েক সেকেন্ডের উত্তর না-ও থাকতে পারে, আর failover-এর সময় write বন্ধ — পরীক্ষার মাঝে অগ্রহণযোগ্য।' },
            { label: 'শুধু Redis (মেমরিতে), পরীক্ষা শেষে DB-তে কপি', ok: false, why: 'দ্রুত, কিন্তু Redis-এর async replication-এ failover-এ লেখা হারাতে পারে — “কোনো উত্তর হারাবে না” শর্ত ভাঙে।' },
            { label: 'Kafka (RF=৩, acks=all) টেকসই buffer + Cassandra/DynamoDB-ধরনের store (attempt_id partition, quorum write) + Redis-এ resume অবস্থা', ok: true, why: 'তিন AZ-এ replicate হওয়া টেকসই লেখা, horizontal write scale, AZ বন্ধেও চালু; Redis শুধু দ্রুত পড়ার cache — হারালে store থেকে আবার বানানো যায়।' },
            { label: 'প্রতিটি উত্তর একটা ফাইল হিসেবে S3-এ', ok: false, why: 'টেকসই, কিন্তু সেকেন্ডে হাজারো ছোট object লেখা ব্যয়বহুল ও ধীর, আর resume-এ একজনের ১০০টা ফাইল পড়া অদক্ষ।' },
          ],
        },
        {
          t: 'decide',
          title: 'Surge হিসাব পিছিয়ে গেলে',
          situation: 'বৃষ্টির সন্ধ্যায় গুলশানে surge ২.২x। হঠাৎ stream processor-এর একটা নোড আটকে যাওয়ায় ৮ মিনিট ধরে surge map আপডেট হচ্ছে না; এর মধ্যে বৃষ্টি থেমেছে, অনেক ড্রাইভার এলাকায় এসেছে। Pricing Service কী করবে?',
          options: [
            { label: 'শেষ জানা মান (২.২x) রাখবে যতক্ষণ না নতুন মান আসে', ok: false, why: 'পুরনো উঁচু দাম যাত্রীর প্রতি অন্যায্য, রাইড কমবে, আর অভিযোগ ও নিয়ন্ত্রকের প্রশ্ন আসবে।' },
            { label: 'Surge মানের বয়স ৩ মিনিট ছাড়ালে গুণক ধীরে ধীরে ১.০x-এর দিকে নামাবে, alert দেবে', ok: true, why: 'অজানা অবস্থায় যাত্রীর পক্ষে নিরাপদ দিকে যাওয়া; ধীরে নামানোয় হঠাৎ ধাক্কা নেই; on-call ঠিক করবে।' },
            { label: 'কোট দেওয়া বন্ধ করবে', ok: false, why: 'Surge সহায়ক ব্যবস্থা — এর ব্যর্থতায় মূল সেবা (রাইড) বন্ধ করা অপ্রয়োজনীয় outage।' },
            { label: 'র‍্যান্ডম একটা গুণক (১.০–২.০) দেবে', ok: false, why: 'অপূর্বানুমেয় ও অন্যায্য, কোনো যুক্তি নেই।' },
          ],
        },
        {
          t: 'decide',
          title: 'QR পেমেন্টে timeout',
          situation: 'গ্রাহক ৮৫০ টাকার পেমেন্টে PIN দিল, অ্যাপ ১৫ সেকেন্ড ঘুরে “Network error” দেখাল। দোকানদারের sound box-এ কিছু বাজেনি। গ্রাহক আবার চেষ্টা করতে চায়। সিস্টেম কী করবে?',
          options: [
            { label: 'নতুন idempotency key দিয়ে নতুন পেমেন্ট শুরু করতে দেবে', ok: false, why: 'প্রথমটা আসলে সফল হয়ে থাকলে টাকা দুবার কাটবে।' },
            { label: 'একই idempotency key দিয়ে স্ট্যাটাস জিজ্ঞেস করবে; pending হলে “প্রক্রিয়াধীন” দেখিয়ে inquiry চালাবে — সফল হলে দোকানদারকে বিজ্ঞপ্তি, না হলে reversal নিশ্চিত করে তবেই নতুন পেমেন্টের অনুমতি', ok: true, why: 'অবস্থা অজানা থাকলে আগে জানা; idempotency ও inquiry/reversal মিলে exactly-once প্রভাব নিশ্চিত হয়।' },
            { label: 'Sound box বাজেনি, তাই পেমেন্ট ব্যর্থ ধরে নেবে', ok: false, why: 'বিজ্ঞপ্তি আর পেমেন্ট আলাদা পথ — বিজ্ঞপ্তি দেরিতে বা হারিয়েও যেতে পারে, টাকা কিন্তু কেটে থাকতে পারে।' },
            { label: 'গ্রাহককে নগদ দিতে বলবে, পরে ফেরতের আবেদন করতে বলবে', ok: false, why: 'সিস্টেম নিজেই অবস্থা নির্ধারণ করতে পারে; গ্রাহকের ঘাড়ে বোঝা দেওয়া খারাপ অভিজ্ঞতা।' },
          ],
        },
      ],
      deep: [
        { t: 'h', text: 'ইন্টারভিউয়ারের follow-up প্রশ্ন ও মডেল উত্তর' },
        { t: 'h3', text: 'অনলাইন পরীক্ষা — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Decryption key সবার জন্য একটা হলে ১০:০০-এর পর কেউ সেটা শেয়ার করলে কী ক্ষতি?', a: 'কোনো ক্ষতি নেই — ১০:০০-এ সবাই তো key পাচ্ছেই। ঝুঁকি শুধু ১০:০০-এর **আগে** key ফাঁস। তাই key Key Service-এ HSM/secret manager-এ, শুধু নির্ধারিত সময়ে প্রকাশযোগ্য, অ্যাক্সেস কঠোরভাবে লগ। বাড়তি সুরক্ষা চাইলে প্রতিটি প্রশ্ন বা প্রশ্ন-সেট আলাদা key-তে, আর একাধিক প্রশ্নপত্র সেট (শিক্ষার্থীভেদে আলাদা সেট), যাতে একটা ফাঁসে সবার পরীক্ষা নষ্ট না হয়।' },
            { q: 'শিক্ষার্থী বলছে “আমার সময় কম পেয়েছি, লোড হতে ৫ মিনিট লেগেছে” — কীভাবে যাচাই ও ন্যায্যতা?', a: 'সার্ভারে প্রতিটি attempt-এর ঘটনাক্রম লগ: key পাওয়ার সময়, প্রথম উত্তর সেভের সময়, প্রতিটি sync, disconnect-reconnect। Deadline সবার জন্য এক হতে পারে (১১:০০) বা প্রতি জনের key পাওয়ার সময় থেকে ৬০ মিনিট — দ্বিতীয়টি ব্যক্তিগত দেরি পুষিয়ে দেয় কিন্তু প্রশ্ন ফাঁসের জানালা লম্বা করে। সাধারণত: নির্দিষ্ট সমাপ্তি সময়, আর লগ-প্রমাণিত সিস্টেম-ত্রুটিতে নীতি অনুযায়ী অতিরিক্ত সময়।' },
            { q: 'Proctoring-এর webcam snapshot ১০ লাখ জন থেকে — bandwidth ও storage?', a: 'ধরা যাক প্রতি ২ মিনিটে একটা ৩০ KB ছবি → ১০ লাখ × ৩০ snapshot × ৩০ KB = ৯০০ GB প্রতি পরীক্ষায়, গড় ~২৫০ MB/s — সামলানো যায়, কিন্তু উত্তর-সেভের সাথে প্রতিযোগিতা করা উচিত নয়। তাই আলাদা endpoint ও কম অগ্রাধিকার, client-এ queue (পরে পাঠানো চলে), চাপে হার কমানো। পর্যালোচনা পরীক্ষার পরে: ML দিয়ে সন্দেহজনক (মুখ নেই, দুটো মুখ) চিহ্নিত, মানুষ যাচাই। গোপনীয়তা নীতি ও মুছে ফেলার সময়সীমা নির্ধারিত।' },
            { q: 'একই প্রশ্নের অপশনের ক্রম শিক্ষার্থীভেদে আলাদা হলে grading কীভাবে?', a: 'Client শুধু দেখানোর সময় ক্রম বদলায়, কিন্তু উত্তর পাঠায় অপশনের **আসল id** দিয়ে (দেখানো অবস্থান নয়)। অথবা সার্ভার `shuffle_seed` দিয়ে একই permutation আবার তৈরি করে উল্টে মিলায়। আসল id পাঠানো সহজ ও ভুলের সুযোগ কম; grading তখন সাধারণ তুলনা।' },
          ],
        },
        { t: 'h3', text: 'Surge Pricing — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Hexagon কেন, বর্গক্ষেত্র কেন নয়?', a: 'Hexagon-এর ছয়টা প্রতিবেশীই কেন্দ্র থেকে সমান দূরত্বে; বর্গক্ষেত্রে পাশের ৪টা এক দূরত্বে আর কোণের ৪টা বেশি দূরে — স্থানিক smoothing ও “কাছের এলাকা” হিসাব অসম হয়। Hexagon দিয়ে মসৃণভাবে পরিধি ধরা যায় (k-ring), আর H3-এর মতো লাইব্রেরি বিভিন্ন resolution-এ hierarchical সেল দেয় — শহরের কেন্দ্রে ছোট, শহরতলিতে বড় সেল ব্যবহার করা যায়।' },
            { q: 'Surge যাত্রীদের কাছে কীভাবে ব্যাখ্যা করবেন, আর নিয়ন্ত্রকের প্রশ্নে কী দেখাবেন?', a: 'অ্যাপে স্পষ্টভাবে গুণক বা বাড়তি অঙ্ক এবং কারণ (“এই এলাকায় চাহিদা বেশি”), আর কোট lock। নিয়ন্ত্রকের জন্য surge_history-তে প্রতি সেল ও মিনিটে demand, supply, কাঁচা অনুপাত, প্রয়োগ করা গুণক ও কোন নীতি (সীমা) প্রয়োগ হয়েছে — যেকোনো সময়ের দাম কেন এমন ছিল তা পুনর্গঠন করা যায়। দাম নির্ধারণে ইউজারের ব্যক্তিগত বৈশিষ্ট্য (ফোনের মডেল, ব্যাটারি) ব্যবহার না করার নীতি নথিভুক্ত।' },
            { q: 'নতুন surge algorithm কীভাবে নিরাপদে পরীক্ষা করবেন?', a: 'প্রথমে shadow mode: নতুন algorithm পাশাপাশি গুণক হিসাব করে, প্রয়োগ হয় না — পুরনোর সাথে তুলনা। তারপর শহর বা সময়-ভিত্তিক switchback পরীক্ষা (একই এলাকায় পালা করে পুরনো ও নতুন), কারণ ইউজার-ভিত্তিক A/B-তে দুই দলের ড্রাইভার একই — বাজারের প্রভাব মিশে যায়। মাপকাঠি: রিকোয়েস্ট পূরণের হার, অপেক্ষার সময়, ড্রাইভার আয়, যাত্রী ধরে রাখা।' },
          ],
        },
        { t: 'h3', text: 'QR পেমেন্ট — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Interoperable QR-এ গ্রাহকের wallet কীভাবে জানে কোন provider-এর মার্চেন্ট?', a: 'QR-এর merchant account তথ্যে একটা globally unique identifier (provider-এর id + মার্চেন্ট id) থাকে। গ্রাহকের অ্যাপ নিজের মার্চেন্ট হলে সরাসরি; অন্য provider-এর হলে switch-এর directory সেবা থেকে resolve করে নাম ও যাচাই তথ্য আনে, এবং পেমেন্ট switch-এর মাধ্যমে রুট হয়। এটা কার্ড network-এর BIN routing-এর মতো ধারণা।' },
            { q: 'Dynamic QR-এ একই QR দুবার স্ক্যান করে দুবার পেমেন্ট হলে?', a: 'Dynamic QR single-use: `qr_codes` row-এ status, পেমেন্টের সময় `UPDATE qr_codes SET status=\'paid\', txn_id=? WHERE id=? AND status=\'active\' AND expires_at > now()` — শুধু প্রথমটা সফল, দ্বিতীয়টা “এই বিল ইতিমধ্যে পরিশোধিত”। একই ledger transaction-এ এটা করলে QR-এর অবস্থা ও টাকা একসাথে বদলায়।' },
            { q: 'Sound box-এ বার্তা পৌঁছানোর নিশ্চয়তা কীভাবে, আর কেউ জাল বার্তা পাঠালে?', a: 'MQTT QoS ১ — যন্ত্র ack না দিলে broker আবার পাঠায়; প্রতিটি বার্তায় txn_id, যন্ত্র duplicate বাদ দেয়। সংযোগ বিচ্ছিন্ন থাকলে persistent session-এ বার্তা জমা থাকে। জাল বার্তা ঠেকাতে যন্ত্রপ্রতি আলাদা certificate দিয়ে mutual TLS, প্রতিটি যন্ত্র শুধু নিজের topic-এ subscribe করতে পারে, আর বার্তায় সার্ভারের সই। দোকানদারের অ্যাপে লেনদেনের তালিকাই চূড়ান্ত প্রমাণ।' },
          ],
        },
        { t: 'h3', text: 'Stories — follow-up' },
        {
          t: 'qa',
          items: [
            { q: 'Tray inbox-এ entry-গুলো মেয়াদ শেষে কীভাবে সরবে? Redis sorted set-এ member-ভিত্তিক TTL নেই।', a: 'Score হিসেবে story-র সময় রাখা হয়, তাই tray পড়ার সময় `ZREMRANGEBYSCORE tray:{u} -inf (now − 24h)` দিয়ে পুরনো entry ছাঁটাই, আর পুরো key-তে একটা TTL (যেমন ২৫ ঘণ্টা, প্রতি নতুন entry-তে নবায়ন)। তাছাড়া প্রতিটি author-এর সর্বশেষ সক্রিয় story আসলেই আছে কিনা পড়ার পথে Story Service থেকে যাচাই — লেখক story মুছে দিলেও tray ঠিক থাকে।' },
            { q: 'লেখক একটা story মুছে দিল — কতক্ষণে সব জায়গা থেকে যাবে?', a: 'Story row-এ deleted চিহ্ন (বা মুছে ফেলা) সাথে সাথে — পড়ার পথে ফিল্টার হওয়ায় নতুন কেউ আর দেখবে না। কিন্তু যার ডিভাইসে prefetch হয়ে গেছে সে cache থেকে কয়েক সেকেন্ড দেখতে পারে; client পরের sync-এ মুছে ফেলে। CDN-এর signed URL-এর মেয়াদ ছোট রাখা, প্রয়োজনে CDN purge। এটা নীতিতে স্পষ্ট রাখা ভালো — “মুছে দিলে সাথে সাথে নতুন দর্শকের কাছে অদৃশ্য”।' },
            { q: 'Story-র “seen” অবস্থা একাধিক ডিভাইসে কীভাবে মিলবে?', a: 'Seen অবস্থা সার্ভারে `seen:{viewer}` → author → শেষ দেখা story-র সময়। একটা ডিভাইসে দেখলে view batch সার্ভারে যায়, আপডেট হয়; অন্য ডিভাইস tray নেওয়ার সময় এই অবস্থা পায়। কয়েক সেকেন্ডের দেরি গ্রহণযোগ্য। সংঘাত হলে বড় timestamp জেতে — seen কখনো “unseen”-এ ফেরে না (monotonic)।' },
          ],
        },
        {
          t: 'solved',
          company: 'Uber',
          year: '২০১৮ (প্রকাশ্য ব্লগ)',
          title: 'H3 — শহরকে hexagon-এ ভাগ করে বাজার বোঝা',
          problem: 'Surge pricing, dispatch ও চাহিদা বিশ্লেষণে শহরকে এমনভাবে ভাগ করা দরকার ছিল যাতে এলাকাগুলো তুলনীয়, প্রতিবেশী খোঁজা সহজ, আর বিভিন্ন সূক্ষ্মতায় কাজ করা যায়।',
          impact: 'অসম আকারের অঞ্চল (যেমন প্রশাসনিক এলাকা) বা বর্গক্ষেত্রে স্থানিক বিশ্লেষণ ও smoothing অসম ও ত্রুটিপূর্ণ হয়।',
          solution: 'কোম্পানির প্রকাশিত ব্লগ অনুযায়ী তারা H3 নামে একটা hexagonal hierarchical spatial index তৈরি ও ওপেন সোর্স করে — পৃথিবীকে বিভিন্ন resolution-এর hexagon-এ ভাগ করে, প্রতিটি সেলের একটা 64-bit id, আর প্রতিবেশী ও parent/child সেল সহজে বের করা যায়। ব্লগে pricing ও dispatch-এর মতো marketplace কাজে এর ব্যবহারের কথা বলা হয়েছে।',
          result: 'H3 এখন অনেক কোম্পানি ও geospatial টুলে ব্যবহৃত একটা প্রচলিত লাইব্রেরি।',
          concepts: ['H3', 'hexagonal grid', 'spatial smoothing', 'geospatial index'],
        },
        { t: 'h', text: 'স্কোরিং রুব্রিক' },
        {
          t: 'table',
          head: ['দিক', 'দুর্বল', 'ভালো', 'চমৎকার'],
          rows: [
            ['Spike বোঝা', 'গড় লোড ধরে ডিজাইন', 'Peak হিসাব (১০:০০, সন্ধ্যা, বৃষ্টি)', 'কাজ সময়ে সরিয়েছেন — আগে (pre-distribute), পরে (async), মুহূর্তে শুধু ছোট কাজ'],
            ['ন্যায্যতা ও নীতি', 'উল্লেখ নেই', 'সার্ভার টাইমার, surge সীমা', 'সবার জন্য সমান শুরু, পুনর্গঠনযোগ্য ইতিহাস, fail-safe দিক (১.০x-এর দিকে)'],
            ['টাকার সঠিকতা', 'Retry-তে দ্বিতীয় কাটা সম্ভব', 'Idempotency key', 'অজানা অবস্থায় inquiry/reversal, single-use dynamic QR, বিজ্ঞপ্তি ও পেমেন্ট আলাদা'],
            ['Fan-out', 'সবাইকে সব কিছু', 'Hybrid fan-out', 'শুধু ছোট সংকেত fan-out, পড়ার পথে মেয়াদ ও audience যাচাই, read repair'],
            ['Failure', 'Happy path', 'AZ, নেট বিচ্ছিন্নতা, worker lag', 'প্রতিটি ব্যর্থতায় ব্যবহারকারীর অভিজ্ঞতা কী হবে তা নির্দিষ্ট করেছেন (local save, প্রক্রিয়াধীন বার্তা, stale surge decay)'],
            ['বাংলাদেশি প্রেক্ষাপট', 'সাধারণ উত্তর', 'মোবাইল নেটওয়ার্কের সীমা উল্লেখ', 'Data সাশ্রয়ী prefetch, sound box, roll-ভিত্তিক slot — স্থানীয় বাস্তবতা থেকে ডিজাইন'],
          ],
          caption: 'এই সেটে স্থানীয় বাস্তবতা (নেটওয়ার্ক, ছোট দোকান, ভর্তি পরীক্ষার সংস্কৃতি) ডিজাইনে আনতে পারা বাড়তি শক্তিশালী সংকেত',
        },
        {
          t: 'note',
          kind: 'info',
          title: 'সংযোগ',
          text: 'CDN ও caching (লেভেল ২), stream processing ও geospatial (লেভেল ৭), news feed-এর hybrid fan-out (লেভেল ৭–৮), idempotency (লেভেল ৪), আর সেট ১ ও ৬-এর wallet/ledger — এই সেটে সব একসাথে।',
        },
      ],
      interview: [
        { q: '১০ লাখ শিক্ষার্থীর পরীক্ষায় প্রশ্নপত্র কীভাবে ঠিক ১০:০০-তে সবার কাছে পৌঁছাবেন?', a: 'প্রশ্নপত্র ১০:০০-তে পাঠালে ২ TB এক মিনিটে লাগে (~২৭০ Gbps) — কেউ কেউ কয়েক মিনিট দেরিতে পাবে, যা অন্যায্য। তার বদলে প্রশ্নপত্র encrypt করে ৯:৩০ থেকে CDN-এর মাধ্যমে আগাম ডাউনলোড, ১০:০০-তে শুধু ছোট decryption key প্রকাশ। মুহূর্তের লোড হাজার গুণ কমে, সবাই প্রায় একই সাথে শুরু করে। Key-র গোপনীয়তাই সুরক্ষা, তাই key সার্ভিস কঠোরভাবে সুরক্ষিত ও নির্ধারিত সময়ে উন্মুক্ত।' },
        { q: 'অনলাইন পরীক্ষায় শেষ মিনিটের submit spike কীভাবে এড়াবেন?', a: 'Submit-কে আলাদা ঘটনা না রেখে প্রতিটি উত্তর ক্রমাগত (কয়েক সেকেন্ডে batch) সেভ করা, আর সার্ভারে সংরক্ষিত deadline পার হলে সার্ভার নিজেই সর্বশেষ সেভ করা উত্তর চূড়ান্ত ধরে। তাহলে ১১:০০-তে বিশেষ কিছু ঘটে না, লোড পুরো ঘণ্টায় স্থির। উপরি লাভ: নেট কাটলেও সর্বশেষ সেভ পর্যন্ত উত্তর নিরাপদ, আর ব্রাউজারের local storage-এ বাকিটা।' },
        { q: 'Surge pricing-এ দামের লাফালাফি কীভাবে কমাবেন?', a: 'সময়ে smoothing — নতুন মান আগের মানের সাথে ওজনযুক্ত গড় এবং প্রতি মিনিটে সর্বোচ্চ পরিবর্তনের সীমা। স্থানে smoothing — পাশের hexagon-গুলোর সাথে মিলিয়ে, যাতে রাস্তা পার হলে দাম দ্বিগুণ না হয়। Hysteresis — বাড়ার ও কমার threshold আলাদা। আর চাহিদার পূর্বাভাস ব্যবহার করে আগেই ড্রাইভার আকর্ষণ, যাতে surge → supply → surge-পতনের দোলন কম হয়।' },
        { q: 'Static আর dynamic QR-এর পার্থক্য ও ঝুঁকি কী?', a: 'Static QR-এ শুধু মার্চেন্টের পরিচয়, অঙ্ক গ্রাহক লেখে — ছাপিয়ে যেকোনো জায়গায় লাগানো যায়, কোনো যন্ত্র লাগে না, কিন্তু ভুল অঙ্ক ও স্টিকার বদলে প্রতারণার ঝুঁকি। Dynamic QR প্রতিটি বিলের জন্য POS-এ তৈরি, অঙ্ক ও order reference সহ, মেয়াদ কয়েক মিনিট ও single-use — নির্ভুল ও স্বয়ংক্রিয় reconciliation, কিন্তু যন্ত্র ও সংযোগ লাগে। দুই ক্ষেত্রেই অ্যাপে সার্ভার-যাচাই করা মার্চেন্টের নাম দেখানো আসল সুরক্ষা।' },
        { q: 'পেমেন্টে timeout হলে “অবস্থা অজানা” কীভাবে সামলাবেন?', a: 'Timeout মানে ব্যর্থতা নয় — টাকা কেটে থাকতে পারে। লেনদেন pending রাখা, গ্রাহককে “প্রক্রিয়াধীন” দেখানো, আর নির্দিষ্ট সময় পর inquiry বার্তা পাঠানো। সফল পাওয়া গেলে সফল, “পাওয়া যায়নি” হলে reversal নিশ্চিত করে তবে ব্যর্থ। Client একই idempotency key দিয়ে স্ট্যাটাস চায়, তাই retry কখনো দ্বিতীয় লেনদেন বানায় না। অবস্থা নিশ্চিত হওয়ার আগে গ্রাহককে আবার পেমেন্ট করতে বলা নয়।' },
        { q: 'Stories-এ tray কীভাবে বানাবেন যাতে দ্রুত হয় কিন্তু তারকার story-তে কোটি লেখা না লাগে?', a: 'Hybrid: সাধারণ লেখক story দিলে follower-দের tray inbox-এ (Redis sorted set) শুধু “author_id, সর্বশেষ সময়” — একটা ছোট entry। তারকাদের ক্ষেত্রে fan-out নয়; tray পড়ার সময় ইউজারের ফলো করা তারকাদের সক্রিয় story আলাদাভাবে টেনে (pull) মেশানো হয়। তারপর মেয়াদ ও audience ফিল্টার, না-দেখা আগে ও ঘনিষ্ঠতা অনুযায়ী র‍্যাঙ্ক। এতে পড়া দ্রুত, আর লেখার খরচ সীমিত।' },
        { q: '২৪ ঘণ্টা পর story মোছা কেন শুধু একটা ব্যাকগ্রাউন্ড job-এর উপর ছাড়বেন না?', a: 'Job পিছিয়ে বা থেমে গেলে মেয়াদোত্তীর্ণ story দেখা যাবে — গোপনীয়তার প্রতিশ্রুতি ভঙ্গ। তাই সঠিকতা আসে পড়ার পথ থেকে: প্রতিটি story-তে expires_at, প্রতিটি read-এ ফিল্টার; CDN-এর signed URL-এর মেয়াদও সীমিত। Storage-এর TTL ও lifecycle rule শুধু জায়গা খালি করার কাজ করে — সেটা দেরিতে হলে খরচ বাড়ে, কিন্তু ভুল কিছু দেখায় না।' },
      ],
      takeaways: [
        'পূর্বনির্ধারিত spike-এ কাজকে সময়ে সরান: আগে (encrypted প্রশ্নপত্র CDN-এ), পরে (grading, proctoring পর্যালোচনা), মুহূর্তে শুধু ছোট কাজ (key, autosave)',
        'অনলাইন পরীক্ষা: সার্ভারের deadline, ক্রমাগত autosave + local কপি, deadline-এ সার্ভারে চূড়ান্ত — শেষের submit spike-ই নেই',
        'Surge: H3 সেলে stream aggregation, curve + সময় ও স্থানে smoothing + সীমা, signed quote lock, পুরনো মানে ১.০x-এর দিকে fail-safe',
        'QR পেমেন্ট: QR শুধু ঠিকানা, যাচাই করা নাম দেখানো আসল সুরক্ষা; idempotency + inquiry/reversal, single-use dynamic QR, ledger সত্যের উৎস, sound box-এ MQTT',
        'Stories: শুধু “নতুন আছে” সংকেতের hybrid fan-out, পড়ার পথে মেয়াদ ও audience যাচাই, CDN + data-সাশ্রয়ী prefetch, batch view ইভেন্ট',
      ],
      quiz: [
        {
          q: '১০ লাখ শিক্ষার্থী, ২ MB প্রশ্নপত্র। ১০:০০-তে সার্ভার থেকে পাঠানোর বদলে আগাম encrypted ডাউনলোড + key-র মূল সুবিধা?',
          options: ['Storage কম লাগে', 'মুহূর্তের লোড ২ TB থেকে কয়েক শো MB-তে নামে, সবাই প্রায় একসাথে শুরু করে', 'Encryption দ্রুত', 'Proctoring সহজ হয়'],
          answer: 1,
          why: 'ভারী কাজ আগে ছড়িয়ে দেওয়া হয়েছে; মুহূর্তে শুধু ছোট key — ন্যায্যতা ও নির্ভরযোগ্যতা দুটোই।',
        },
        {
          q: 'অনলাইন পরীক্ষার টাইমার কার ঘড়িতে চলা উচিত?',
          options: ['শিক্ষার্থীর ডিভাইসের ঘড়ি', 'সার্ভারে সংরক্ষিত deadline; ডিভাইস শুধু server_time দিয়ে সংশোধন করে দেখায়', 'CDN-এর ঘড়ি', 'যেকোনো একটা'],
          answer: 1,
          why: 'ডিভাইসের ঘড়ি বদলানো যায়; চূড়ান্ত সীমা সার্ভারে থাকলে কেউ বেশি সময় নিতে পারে না।',
        },
        {
          q: '১০ লাখ শিক্ষার্থী × ১০০ উত্তর, ১ ঘণ্টায়। গড় write হার প্রায় কত?',
          options: ['~২,৮০০/s', '~২৮,০০০/s', '~২,৮০,০০০/s', '~২৮ লাখ/s'],
          answer: 1,
          why: '১০ কোটি উত্তর ÷ ৩,৬০০ s ≈ ২৭,৮০০/s।',
        },
        {
          q: 'Surge map ৮ মিনিট আপডেট হয়নি। সবচেয়ে যুক্তিসঙ্গত আচরণ?',
          options: ['শেষ মান রেখে দেওয়া', 'গুণক ধীরে ধীরে ১.০x-এর দিকে নামানো ও alert', 'কোট বন্ধ', 'সর্বোচ্চ surge প্রয়োগ'],
          answer: 1,
          why: 'অজানা অবস্থায় যাত্রীর পক্ষে নিরাপদ দিকে fail করা, আর মূল সেবা চালু রাখা।',
        },
        {
          q: 'QR কোডের CRC ফিল্ড কী থেকে রক্ষা করে?',
          options: ['জাল QR', 'স্ক্যানের সময় ডেটা নষ্ট হওয়া (ত্রুটি শনাক্তকরণ)', 'টাকা চুরি', 'Replay attack'],
          answer: 1,
          why: 'CRC কেউ নতুন করে হিসাব করে দিতে পারে — এটা নিরাপত্তা নয়। জালিয়াতি ঠেকায় সার্ভার-যাচাই করা মার্চেন্টের নাম দেখানো।',
        },
        {
          q: 'QR পেমেন্টে timeout-এর পর গ্রাহক আবার চেষ্টা করলে দুবার টাকা কাটা ঠেকানোর মূল উপায়?',
          options: ['গ্রাহককে ১০ মিনিট অপেক্ষা করতে বলা', 'একই idempotency key দিয়ে স্ট্যাটাস জিজ্ঞাসা ও অজানা হলে inquiry/reversal', 'Sound box বাজেনি দেখে ব্যর্থ ধরা', 'নতুন key দিয়ে আবার পেমেন্ট'],
          answer: 1,
          why: 'Idempotency key retry-কে নিরাপদ করে, আর inquiry/reversal অজানা অবস্থা নির্ধারণ করে।',
        },
        {
          q: 'Stories-এ ১ কোটি follower-এর তারকার story-র জন্য tray-তে কী করা উচিত?',
          options: ['১ কোটি follower-এর inbox-এ entry লেখা', 'Fan-out না করে tray পড়ার সময় pull করে মেশানো', 'তারকাদের story tray-তে না দেখানো', 'প্রতিটি follower-কে push notification'],
          answer: 1,
          why: 'বিশাল fan-out অপচয় (অনেকে আজ অ্যাপ খুলবে না); hybrid মডেলে তারকা pull।',
        },
        {
          q: 'মেয়াদোত্তীর্ণ story কখনো দেখানো হবে না — এটা নিশ্চিত করার সবচেয়ে নির্ভরযোগ্য উপায়?',
          options: ['প্রতি মিনিটে মোছার job', 'প্রতিটি read-এ expires_at ফিল্টার (lazy), storage TTL শুধু জায়গা খালির জন্য', 'Client-এ টাইমার', 'CDN cache ২৪ ঘণ্টা'],
          answer: 1,
          why: 'Job ব্যর্থ হতে পারে; পড়ার পথের যাচাই সবসময় সঠিকতা দেয়।',
        },
      ],
    },
  ],
}
