'use client';

import React from 'react';
import { AIChatPanel } from '@/components/ai-chat-panel';

export default function AssistantPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[#0c2340] dark:text-white">Student&apos;s AI Assistant</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Shivvvv College of Engineering — Ask about your attendance, timetable, exams, fees, scholarships, study plans, programming concepts, or college rules.
        </p>
      </div>
      <AIChatPanel showSidebar />
    </div>
  );
}
