# Release candidate 0.1.0-rc.1

## Draft notes

RescueKit helps volunteer teams publish an introduction, notices and activities. A shared configuration powers a responsive React website and a native WeChat Mini Program. The optional Node.js service accepts expressions of interest, returns a private receipt and supports one reviewer. The Mini Program also runs independently with local sample state.

Start with [the quick start](../README.md). Existing installations have no migration path from any earlier private system. Use a fresh database. No data, credentials or network services from that system are required.

### Limitations

- Chinese sample interface. English and Simplified Chinese documentation.
- One reviewer key, one SQLite instance, no identity proof, mail delivery, record retention jobs or dispatch support.
- Verify WeChat behavior in DevTools and on a test device before a real rollout.
- Source and demo material await a redistribution decision. No public release has been made.

## Maintainer checks

1. Confirm the chain of rights, chosen license, maintainer identity and a tested private security channel. Replace the pending rights notice and package metadata. Update both READMEs and this candidate status.
2. Inspect all reachable objects and author metadata. Review every asset and every newly staged change. Run the documented clean install, tests and distribution checks. Review the notices in both source and built website.
3. Prepare a fresh export from the approved commit. Publish only reviewed files. Do not publish local review notes, generated databases, logs, credentials or original archives.
4. After explicit approval, verify CI and relative links on the intended repository before tagging. Generate checksums per artifact from that tag. A candidate should be marked as a pre-release. Do not label it stable without an additional acceptance decision.
