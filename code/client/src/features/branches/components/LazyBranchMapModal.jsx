import { lazy, Suspense } from 'react';

const BranchMapModal = lazy(() => import('./BranchMapModal.jsx'));

export default function LazyBranchMapModal(props) {
  if (!props.isOpen) return null;
  return (
    <Suspense fallback={null}>
      <BranchMapModal {...props} />
    </Suspense>
  );
}
