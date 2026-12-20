import Greeting from '@/components/(main)/dashboard/greeting';
import { getMe } from '@/server/queries/users';

const DashboardPage = () => <Greeting me={getMe()} />;

export default DashboardPage;
