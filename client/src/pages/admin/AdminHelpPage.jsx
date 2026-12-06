import React from 'react';
import { HelpCircle, Shield, Database, Terminal, FileCode } from 'lucide-react';

const AdminHelpPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Admin Documentation & Helpdesk
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          System administration reference, soft-delete guidelines, and database audit trail
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <Shield className="w-8 h-8 text-blue-500 mb-3" />
          <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">Soft-Delete & Trash</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            All deleted records are preserved in the Recycle Bin. Admins can restore records or perform permanent deletes with audit trails.
          </p>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <Database className="w-8 h-8 text-emerald-500 mb-3" />
          <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">MongoDB Persistence</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Running locally on port 27017. Indexes are maintained on roll numbers, dates, and full-text search parameters.
          </p>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <Terminal className="w-8 h-8 text-purple-500 mb-3" />
          <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">Audit Trail</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            All destructive administrative operations and student admissions record performer IDs and timestamps.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminHelpPage;
