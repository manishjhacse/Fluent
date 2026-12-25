import { useEffect, useEffectEvent } from 'react';
import api from './api.js';

// Wait for the current response before scheduling another poll.
export function useResumeStatus(id, onFinish, onError) {
  const finish = useEffectEvent(onFinish);
  const fail = useEffectEvent(onError);
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;
    async function poll() {
      try {
        const res = await api.get(`/resumes/${id}/status`, { signal });
        if (signal.aborted) return;
        const resume = res.data?.data?.resume;
        if (['pending', 'parsing'].includes(resume?.parseStatus)) {
          timer = setTimeout(poll, 4000);
        } else if (resume?.parseStatus === 'done' || resume?.parseStatus === 'failed') {
          await finish(resume);
        } else {
          fail();
        }
      } catch {
        if (!signal.aborted) fail();
      }
    }
    timer = setTimeout(poll, 4000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id]);
}
