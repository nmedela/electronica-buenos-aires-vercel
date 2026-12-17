'use client';

import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { MuiLinearProgress } from '@/components/ui/MuiPrimitives';
import FormWorkOrder from '@/components/workorders/FormWorkOrder';
import { apiClient } from '@/lib/api-client';

export default function NewWorkOrderPage() {
  const params = useParams<{ clientId?: string }>();
  const router = useRouter();
  const [verified, setVerified] = useState(false);

  const rawClientId = params?.clientId;
  const parsedClientId =
    rawClientId && /^\d+$/.test(rawClientId) && Number(rawClientId) > 0
      ? Number(rawClientId)
      : null;

  useEffect(() => {
    let active = true;
    apiClient.auth
      .verify()
      .then((res) => {
        if (!active) {
          return;
        }
        if (res.code !== 0) {
          router.replace('/login');
          return;
        }
        setVerified(true);
      })
      .catch(() => {
        if (active) {
          router.replace('/login');
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (!verified) {
    return (
      <div className="mui-paper p-4">
        <MuiLinearProgress />
      </div>
    );
  }

  return (
    <FormWorkOrder
      isNew
      initialClientId={parsedClientId}
      onSuccess={() => router.push('/wo')}
    />
  );
}
