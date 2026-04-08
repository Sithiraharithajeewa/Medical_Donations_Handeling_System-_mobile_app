import WelcomeScreen from '../../screens/auth/WelcomeScreen';
import SignInScreen from '../../screens/auth/SignInScreen';
import RegisterScreen from '../../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../../screens/auth/ForgotPasswordScreen';
import { AUTH_ROUTE_NAMES } from '../../navigation/routeNames';

export const authModule = {
  initialRouteName: AUTH_ROUTE_NAMES.WELCOME,
  screens: [
    { name: AUTH_ROUTE_NAMES.WELCOME, component: WelcomeScreen },
    { name: AUTH_ROUTE_NAMES.SIGN_IN, component: SignInScreen },
    { name: AUTH_ROUTE_NAMES.REGISTER, component: RegisterScreen },
    { name: AUTH_ROUTE_NAMES.FORGOT_PASSWORD, component: ForgotPasswordScreen },
  ],
};
