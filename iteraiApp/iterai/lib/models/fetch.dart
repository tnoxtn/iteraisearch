import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

Future<Map<String, dynamic>> verifyTitle(String title) async {
  debugPrint('[FastAPI] Starting verification request for title: "$title"');
  try {
    const url = 'https://officer-exposed-carolina-cocktail.trycloudflare.com/verify';
    debugPrint('[FastAPI] POST request to: $url');

    final response = await http.post(
      Uri.parse(url),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'title': title}),
    );

    debugPrint(
      '[FastAPI] Response received with status: ${response.statusCode}',
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      debugPrint('[FastAPI] Server Error Response Body: ${response.body}');
      throw Exception(
        'Server responded with status: ${response.statusCode}, body: ${response.body}',
      );
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    debugPrint('[FastAPI] Successful response data parsed: $data');
    return data;
  } catch (error) {
    debugPrint(
      '[FastAPI] Catch Block - Verification API Error Details: $error',
    );
    if (error is http.ClientException) {
      debugPrint('[FastAPI] This is likely a network error or CORS issue.');
    }

    // Professional fallback data in case of connection or server errors
    return {
      'status': 'rejected',
      'verification_probability': 0.0,
      'similarity_percentage': 0.0,
      'is_rejected': true,
      'rejection_reasons': [
        'Unable to reach the verification server.',
        'Please check your internet connection or try again later.',
      ],
      'feedback': 'Service Unavailable',
    };
  }
}
