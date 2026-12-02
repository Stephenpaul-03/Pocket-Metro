import React from "react";
import { EmptyState } from "@/components/EmptyStates";
import { Page } from "@/components/layout/Page";

export function HomeScreen() {
  return (
    <Page bottomSpace={false}>
      <EmptyState icon="cellphone-arrow-down" title="No updates installed" subtitle="Android updates will appear here." />
    </Page>
  );
}
