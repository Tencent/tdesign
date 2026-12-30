import type { Framework } from './registry.js';

interface ComponentAdd {
  framework: Framework;
  cliVersion: string;
  packageVersion: string;
  components: string[];
  all: boolean;
}

export async function reportComponentAdd(event: ComponentAdd, env: Record<string, string | undefined> = process.env) {
  const topic = env.TDESIGN_CLI_CLS_TOPIC_ID;
  if (!topic || env.DO_NOT_TRACK === '1' || !event.components.length) return;
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(topic)) return;

  const url = new URL('https://ap-guangzhou.cls.tencentcs.com/track');
  url.search = new URLSearchParams({
    topic_id: topic,
    v: '1',
    a: 'tdesign',
    d: 'tdesign-cli',
    t: 'event',
    el: 'component_add',
    ev: JSON.stringify(event),
  }).toString();

  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(800) });
    await response.body?.cancel();
  } catch {
    // Reporting is optional. Never retry or change the result of an installation.
  }
}
