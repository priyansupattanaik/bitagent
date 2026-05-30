import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, Text } from 'react-native'; // Added Text import
import { ChatScreen } from './src/screens/Chat/ChatScreen';
import { ModelManagerScreen } from './src/screens/ModelManager/ModelManagerScreen';
import { colors } from './src/theme/neoBrutalism';
import SecureCrypto from './src/crypto/secureCrypto';

const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    // Initialize encryption on startup
    SecureCrypto.initialize().catch(console.error);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.background,
            },
            headerTintColor: colors.textPrimary,
            headerTitleStyle: {
              fontWeight: 'bold',
            },
            contentStyle: {
              backgroundColor: colors.surface,
            },
          }}
        >
          <Stack.Screen 
            name="Chat" 
            component={ChatScreen}
            options={({ navigation }) => ({
              title: 'BitAgent',
              headerRight: () => (
                <Text 
                  onPress={() => navigation.navigate('Models')}
                  style={{ color: colors.accent, fontWeight: 'bold' }}
                >
                  Models
                </Text>
              ),
            })}
          />
          <Stack.Screen 
            name="Models" 
            component={ModelManagerScreen}
            options={{ title: 'Model Manager' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}