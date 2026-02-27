import 'package:cloud_firestore/cloud_firestore.dart';

Future<void> saveUserToDB(String uid, String? email) async {
  try {
    await FirebaseFirestore.instance.collection('users').doc(uid).set({
      'email': email,
      'createdAt': FieldValue.serverTimestamp(),
    }, SetOptions(merge: true));
  } catch (e) {
    throw Exception("Failed to save user to DB: $e");
  }
}

// Get user data from Firestore
Future<Map<String, dynamic>?> getUserFromDB(String uid) async {
  try {
    final docSnap = await FirebaseFirestore.instance
        .collection('users')
        .doc(uid)
        .get();
    if (docSnap.exists) {
      return docSnap.data();
    } else {
      return null;
    }
  } catch (e) {
    print("Error getting user data: $e");
    throw e;
  }
}

// Save a recent search query (FIFO max 3)
Future<void> saveRecentSearch(String uid, String query) async {
  if (uid.isEmpty) return;
  try {
    final docRef = FirebaseFirestore.instance.collection('searches').doc(uid);
    final docSnap = await docRef.get();

    List<dynamic> history = [];
    if (docSnap.exists &&
        docSnap.data() != null &&
        docSnap.data()!.containsKey('history')) {
      history = List.from(docSnap.data()!['history']);
    }

    // Remove the query if it already exists to move it to the front
    history.removeWhere((item) => item == query);

    // Add to the front
    history.insert(0, query);

    // Keep only top 3
    if (history.length > 3) {
      history = history.sublist(0, 3);
    }

    await docRef.set({'history': history}, SetOptions(merge: true));
  } catch (e) {
    print("Error saving recent search: $e");
  }
}

// Get recent searches
Future<List<dynamic>> getRecentSearches(String uid) async {
  if (uid.isEmpty) return [];
  try {
    final docRef = FirebaseFirestore.instance.collection('searches').doc(uid);
    final docSnap = await docRef.get();
    if (docSnap.exists &&
        docSnap.data() != null &&
        docSnap.data()!.containsKey('history')) {
      return docSnap.data()!['history'];
    }
    return [];
  } catch (e) {
    print("Error getting recent searches: $e");
    return [];
  }
}
