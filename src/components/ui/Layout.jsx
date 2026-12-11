import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Loading from "../common/Loading";

const Layout = () => {

  return (
    <>
      {/*{isLoading && <Loading />}*/}
      {/*<div className={`min-h-screen flex flex-col ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>*/}
        {/* Conditional Header Logic (if needed) */}
        {/* {fullHeaderPages.includes(location.pathname) ? <OldHeader /> : <Header />} */}
        <main className="flex-grow">
          {/* Suspense fallback for lazy-loaded routes */}
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      {/*</div>*/}
    </>
  );
};

export default Layout;
