import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import SessionLockModal from '../session/SessionLockModal';

const StudentLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0C0E14] text-[#0F172A] dark:text-[#F1F5F9]">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <Topbar isCollapsed={isCollapsed} />

      <main
        className={`pt-16 min-h-screen main-gpu-transition ${
          isCollapsed ? 'pl-[80px]' : 'pl-[280px]'
        }`}
      >
        <div className="p-6 lg:p-8 max-w-[1720px] w-full mx-auto">
          <Outlet />
        </div>
      </main>

      <SessionLockModal />
    </div>
  );
};

export default StudentLayout;
