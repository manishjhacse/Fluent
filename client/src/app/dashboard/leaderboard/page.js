'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import api from '../../../services/api.js';

export default function Leaderboard() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [failed, setFailed] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    try {
      const res = await api.get('/analytics/leaderboard');
      const list = res.data?.data?.leaderboard;
      setLeaderboard(Array.isArray(list) ? list : []);
    } catch (error) {
      setFailed(true);
      console.error('Failed to load leaderboard.', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      return scheduleLoad(fetchLeaderboard);
    }
  }, [isAuthenticated, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body">
          <div className="skeleton-shimmer h-[240px] rounded-3xl" />
        </div>
      </div>
    );
  }

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body reading page-enter">
        {/* Header */}
        <div className="mb-10">
          <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
            Community
          </p>
          <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
            Leaderboard
          </h1>
          <p className="text-[14px] text-steel mt-2">
            Compare average scores and completed interviews.
          </p>
        </div>

        {/* Top 3 Podium */}
        <div className="rank-cards grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10 items-end">
          {!leaderboard.length && <p>{failed ? 'Could not load rankings. Please refresh.' : 'No rankings yet.'}</p>}
          {top3.map((item, idx) => {
            const isFirst = item.rank === 1;
            const orderClass = isFirst ? 'sm:order-2' : idx === 1 ? 'sm:order-1' : 'sm:order-3';
            return (
              <div
                key={item.rank}
                className={`rounded-3xl text-center px-4 py-6 shadow-sm ${orderClass} ${
                  isFirst
                    ? 'border-2 border-cobalt bg-cobalt-light'
                    : 'border border-bone bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full font-bold font-mono flex items-center justify-center mx-auto mb-4 text-[14px] ${
                    isFirst ? 'bg-cobalt text-white' : 'bg-surface-3 text-navy'
                  }`}
                >
                  #{item.rank}
                </div>

                <p className="text-[14px] font-semibold text-navy mb-0.5">
                  {item.name} {item.isCurrentUser && '(You)'}
                </p>
                <p className="text-[12px] text-steel mb-3">
                  {item.role}
                </p>

                <p className="font-display text-[30px] font-normal text-cobalt leading-none">
                  {item.score}%
                </p>
                <p className="text-[11px] text-steel mt-1 font-semibold">
                  {item.interviews} Sessions · {item.badges} Badges
                </p>
              </div>
            );
          })}
        </div>

        {/* Full Table */}
        <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
          <h3 className="text-xl font-semibold leading-tight text-navy mb-5">Rankings</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-bone text-left text-steel">
                  <th className="py-3 font-semibold">Rank</th>
                  <th className="py-3 font-semibold">Candidate</th>
                  <th className="py-3 font-semibold">Role</th>
                  <th className="py-3 font-semibold text-right">Sessions</th>
                  <th className="py-3 font-semibold text-right">Avg Score</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((c) => (
                  <tr
                    key={c.rank}
                    className={`border-b border-surface-3 ${
                      c.isCurrentUser ? 'bg-cobalt-light' : 'bg-transparent'
                    }`}
                  >
                    <td className="py-3.5 font-mono font-bold text-navy">
                      #{c.rank}
                    </td>
                    <td className="py-3.5 font-semibold text-navy">
                      {c.name}{' '}
                      {c.isCurrentUser && (
                        <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-white text-cobalt border border-cobalt-pale ml-1.5">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-steel">{c.role}</td>
                    <td className="py-3.5 text-right text-steel">{c.interviews}</td>
                    <td className="py-3.5 text-right font-mono font-bold text-cobalt">
                      {c.score}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
