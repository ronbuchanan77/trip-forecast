import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function TripListScreen() {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Trips' }} />
      <Text>No trips yet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
