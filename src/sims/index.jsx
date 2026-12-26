import Estimation from './Estimation.jsx'
import LoadBalancer from './LoadBalancer.jsx'
import LRUCache from './LRUCache.jsx'
import ConsistentHashing from './ConsistentHashing.jsx'
import RateLimiter from './RateLimiter.jsx'
import Sharding from './Sharding.jsx'
import Fanout from './Fanout.jsx'
import CAP from './CAP.jsx'
import CircuitBreaker from './CircuitBreaker.jsx'
import ReplicationLag from './ReplicationLag.jsx'
import Kafka from './Kafka.jsx'
import Quorum from './Quorum.jsx'

const SIMS = {
  estimation: Estimation,
  'load-balancer': LoadBalancer,
  'lru-cache': LRUCache,
  'consistent-hashing': ConsistentHashing,
  'rate-limiter': RateLimiter,
  sharding: Sharding,
  fanout: Fanout,
  cap: CAP,
  'circuit-breaker': CircuitBreaker,
  'replication-lag': ReplicationLag,
  kafka: Kafka,
  quorum: Quorum,
}

export function Sim({ name }) {
  const C = SIMS[name]
  return C ? <C /> : null
}
