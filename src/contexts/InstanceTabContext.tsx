import React, { createContext, useContext, useMemo, useState } from "react";
import type { InstanceTabKey } from "@/components/InstanceTabs";

interface InstanceTabContextType {
  tab: InstanceTabKey;
  setTab: (tab: InstanceTabKey) => void;
}

const InstanceTabContext = createContext<InstanceTabContextType | undefined>(
  undefined,
);

export const InstanceTabProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [tab, setTab] = useState<InstanceTabKey>("overview");

  const value = useMemo(() => ({ tab, setTab }), [tab]);

  return (
    <InstanceTabContext.Provider value={value}>
      {children}
    </InstanceTabContext.Provider>
  );
};

export const useInstanceTab = () => {
  const context = useContext(InstanceTabContext);
  if (!context) {
    throw new Error("useInstanceTab must be used within an InstanceTabProvider");
  }
  return context;
};
