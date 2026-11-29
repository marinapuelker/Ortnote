import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Pressable } from 'react-native';
import { NavigationContainer, useNavigationState } from '@react-navigation/native';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import Login from './screens/Login';
import FolderScreen from './screens/FolderScreen';
import HomeScreen from './screens/HomeScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import ProfileScreen from './screens/ProfileScreen';
import PerfilScreen from './screens/PerfilScreen';
import TopHeader from './components/TopHeader';
import NovoPost from './screens/NovoPost';
import { ouvirNaoLidas } from './services/notificacoes';

function BotaoNovoPost({ onPress }) {
  const aberta = useNavigationState(
    (state) => state.routes[state.index]?.name === 'NovoPost'
  );

  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      {({ pressed }) => {
        const preenchido = pressed || aberta;
        return (
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              borderWidth: 2,
              borderColor: '#9e2ad3',
              backgroundColor: preenchido ? '#9e2ad3' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="add" size={30} color={preenchido ? '#fff' : '#9e2ad3'} />
          </View>
        );
      }}
    </Pressable>
  );
}

const Tab = createBottomTabNavigator();

export default function App() {
  const [verificando, setVerificando] = useState(true);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    const cancelar = onAuthStateChanged(auth, (user) => {
      setLogado(!!user && user.emailVerified);
      setVerificando(false);
    });
    return cancelar;
  }, []);

  const [naoLidas, setNaoLidas] = useState(0);

    useEffect(() => {
      if (!logado) {
        setNaoLidas(0);
        return;
      }
      return ouvirNaoLidas(setNaoLidas);
    }, [logado]);

  if (verificando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffda73' }}>
        <ActivityIndicator size="large" color="#8607cf" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        key={logado ? 'app' : 'auth'}
        initialRouteName={logado ? 'Home' : 'Login'}
        backBehavior="history"
        tabBar={(props) =>
          props.state.routes[props.state.index].name === 'Login'
            ? null
            : <BottomTabBar {...props} />
        }
        screenOptions={({ route, navigation }) => ({
          headerShown: true,
          header: () => <TopHeader navigation={navigation} />,

          tabBarActiveTintColor: '#731d9b',
          tabBarInactiveTintColor: '#a5a5a5',
          tabBarShowLabel: false,

          tabBarBackground: () => (
            <LinearGradient
              colors={['#ffe08a', '#fcc066', '#f9a94a']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          ),

          tabBarStyle: {
            position: 'absolute',
            borderTopWidth: 0,
            elevation: 0,
            shadowColor: 'transparent',
            width: '100%',
            left: 0,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },

          tabBarIcon: ({ color }) => {
            let iconName;

            if (route.name === 'Folder') {
              iconName = 'folder-outline';
            } else if (route.name === 'Home') {
              iconName = 'home-outline';
            } else if (route.name === 'Notifications') {
              iconName = 'notifications-outline';
            } else if (route.name === 'Profile') {
              iconName = 'person-outline';
            }

            return <Ionicons name={iconName} size={30} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Login"
          component={Login}
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { flex: 0 },
          }}
        />

        <Tab.Screen name="Folder" component={FolderScreen} />

        <Tab.Screen name="Home" component={HomeScreen} />

        <Tab.Screen
          name="NovoPost"
          component={NovoPost}
          options={{
            tabBarButton: (props) => <BotaoNovoPost onPress={props.onPress} />,
          }}
        />

        <Tab.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{
            tabBarBadge: naoLidas > 0 ? naoLidas : undefined,
            tabBarBadgeStyle: { backgroundColor: '#e53935', color: '#fff', fontSize: 10 },
          }}
        />

        <Tab.Screen name="Profile" component={ProfileScreen} />

        <Tab.Screen
          name="Perfil"
          component={PerfilScreen}
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { flex: 0 },
            tabBarStyle: { display: 'none' },
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}