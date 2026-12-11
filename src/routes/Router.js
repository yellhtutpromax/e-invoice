import {createBrowserRouter, RouterProvider} from 'react-router-dom';
import Layout from '../components/ui/Layout';
import Home from '../pages/Home';
import NotFound from "../pages/NotFound";
import Loading from "../components/common/Loading";
import PrivacyPolicy from "../pages/PrivacyPolicy";
import '../translation/i18n';
import '../assets/css/fonts.css';

// ✅ Define all routes here
const router = createBrowserRouter([
  {
    path: '/',
    // loader: <Loading />,
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/loading', element: <Loading /> },
      { path: '/privacy-policy/', element: <PrivacyPolicy /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

// ✅ Component to wrap RouterProvider and show Loading state
const Router = () => {
  return <RouterProvider router={router} />;
};

export default Router;
