import React from 'react';
import { HelpCircle, Mail, Phone, BookOpen, ShieldCheck } from 'lucide-react';

const StudentHelpPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Help & Support
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Campus assistance, examination queries, fee helpdesk, and technical support
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
            <Mail className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">Academic Administration</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            For course change requests, syllabus inquiries, or exam schedule issues.
          </p>
          <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            academics@asms.edu • Mon - Sat (9 AM - 5 PM)
          </div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
            <Phone className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">Fee Accounts Desk</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            For receipt verification, fee concession applications, or online payment glitches.
          </p>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            accounts@asms.edu • +91 98000 12345
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="font-bold text-base text-gray-900 dark:text-white">Frequently Asked Questions</h3>

        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
            <div className="font-bold text-gray-900 dark:text-white mb-1">How can I download my fee payment receipt?</div>
            <div className="text-gray-500 dark:text-gray-400">
              Navigate to the Fees module or your Student Dashboard and click "Download Fee Receipt" to generate an official computer-signed PDF.
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
            <div className="font-bold text-gray-900 dark:text-white mb-1">What is the minimum attendance threshold required?</div>
            <div className="text-gray-500 dark:text-gray-400">
              An overall attendance score of 75% or higher is mandatory to sit for final semester examinations.
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
            <div className="font-bold text-gray-900 dark:text-white mb-1">How does Session Auto-Lock work?</div>
            <div className="text-gray-500 dark:text-gray-400">
              Click on your profile avatar in the bottom-left corner and choose "Autolock Identities". You can resume your session securely with your password without re-authenticating from scratch.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentHelpPage;
