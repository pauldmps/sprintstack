import type { User } from '@sprintstack/api-client/endpoints/users';
import { Suspense } from 'react';
import FirstName from './first-name';
import { NameSkeleton } from './skeletons';
import Today from './today';

const Greeting = ({ me }: { me: Promise<User> }) => (
  <div className="flex flex-col gap-2">
    <Today />
    <h1 className="headline text-7xl leading-none">
      Hello,
      <span className="text-brand-ink ml-4">
        <Suspense fallback={<NameSkeleton />}>
          <FirstName me={me} />
        </Suspense>
        .
      </span>
    </h1>
  </div>
);

export default Greeting;
