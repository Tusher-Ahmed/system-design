# সিস্টেম ডিজাইন পাঠশালা

শূন্য থেকে অ্যাডভান্সড পর্যন্ত বাংলায় সিস্টেম ডিজাইন শেখার একটি ইন্টারেক্টিভ React অ্যাপ। লেভেল অনুযায়ী সাজানো, প্রতিটি লেসনে সহজ উপমা, উদাহরণ ডেটাসহ পরিস্থিতি, ডায়াগ্রাম, trade-off, সাধারণ ভুল আর কুইজ।

## লেভেলসমূহ

| লেভেল | বিষয় |
|---|---|
| ০ | শুরুর আগে — সিস্টেম ডিজাইন কী, requirement, ৫ ধাপের কাঠামো |
| ১ | ভিত্তি — ওয়েব কীভাবে কাজ করে, DNS, TCP/UDP, HTTP, REST, latency, estimation |
| ২ | মূল বিল্ডিং ব্লক — scaling, load balancer, proxy, caching, CDN, SQL, indexing, NoSQL, storage |
| ৩ | ডেটা স্কেলিং — replication, sharding, consistent hashing, CAP, consistency, quorum |
| ৪ | যোগাযোগ ও Async — queue, Kafka, event-driven, WebSocket, gRPC, GraphQL, rate limiting |
| ৫ | ডিস্ট্রিবিউটেড সিস্টেম — microservices, Saga, outbox, Raft, lock, clock, Bloom filter |
| ৬ | নির্ভরযোগ্যতা ও নিরাপত্তা — availability, failover, circuit breaker, observability, auth |
| ৭ | অ্যাডভান্সড প্যাটার্ন — Snowflake ID, search, geospatial, video streaming, feed, chat |
| ৮ | কেস স্টাডি — URL shortener, Netflix, WhatsApp, X, Instagram, Telegram |
| ৯ | ইন্টারভিউ ও প্র্যাকটিস — playbook, চিটশিট, প্র্যাকটিস সমস্যা |

মোট ১৫৬টি লেসন। কেস স্টাডিতে আছে Netflix, WhatsApp, X, Instagram, Telegram, YouTube, Spotify, Uber/Pathao, Zoom, Google Docs, Dropbox, Discord, Google Search, ই-কমার্স ও মোবাইল ওয়ালেট — প্রতিটির বাস্তব সমস্যা ও সমাধানসহ।

## প্রতিটি লেসনে

- মূল অংশ: সহজ ধারণা, উপমা, উদাহরণ ডেটা, ডায়াগ্রাম (ধাপে ধাপে অ্যানিমেশন)
- “গভীরে যাই” অ্যাডভান্সড অংশ: internals, বাস্তব incident, প্রোডাকশন চেকলিস্ট
- “কখন ব্যবহার করবেন / করবেন না” — পরিস্থিতিভিত্তিক
- “আপনি হলে কী করতেন?” — সিদ্ধান্ত নেওয়ার অনুশীলন
- ইন্টারভিউ প্রশ্ন, মূল কথা ও কুইজ

## অন্যান্য

- ১২টি ইন্টারেক্টিভ সিমুলেটর: load balancer, LRU cache, consistent hashing, sharding, CAP, rate limiter, fan-out, circuit breaker, replication lag, Kafka, quorum, estimation
- শব্দকোষ (৩৪৩টি টার্ম) ও ফ্ল্যাশকার্ড রিভিশন
- মক ইন্টারভিউ, ১৫০+ প্রশ্নের প্রশ্নব্যাংক, LLD, ৩২টি প্র্যাকটিস সমস্যা

## চালানো

```bash
npm install
npm run dev
```

প্রোডাকশন build: `npm run build` (আউটপুট `dist/` ফোল্ডারে, যেকোনো static হোস্টে চলবে)।

## কনটেন্ট যোগ করা

সব লেসন `src/content/levelN.js` ফাইলে ডেটা হিসেবে রাখা। নতুন লেসন যোগ করতে সংশ্লিষ্ট ফাইলের `lessons` array-তে একটি অবজেক্ট যোগ করুন — ব্লকের ধরন দেখতে `src/components/Blocks.jsx` দেখুন।
