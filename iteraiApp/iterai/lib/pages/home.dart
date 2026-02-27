import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;
import '../models/auth_model.dart';
import '../models/db_model.dart';
import '../models/fetch.dart';
import '../size.dart';
import 'auth.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _stage = 0; // 0: idle, 1: focused, 2: searched
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _searchFocus = FocusNode();

  bool _isVerifying = false;
  Map<String, dynamic>? _verificationResult;

  bool _showRecent = false;
  List<String> _recentSearches = [];

  // Microphone states
  int _micStage = 0; // 0: idle, 1: selecting lang, 2: listening
  String _micLanguage = 'en_US';
  String _transcript = '';

  final stt.SpeechToText _speech = stt.SpeechToText();
  Timer? _silenceTimer;
  StreamSubscription<User?>? _authSubscription;

  @override
  void initState() {
    super.initState();
    _authSubscription = FirebaseAuth.instance.authStateChanges().listen((
      User? user,
    ) async {
      if (user != null) {
        final searches = await getRecentSearches(user.uid);
        if (mounted) {
          setState(() {
            _recentSearches = searches.cast<String>();
          });
        }
      }
    });
  }

  Future<void> _handleLogout() async {
    try {
      await logOut();
      if (mounted) {
        Navigator.of(
          context,
        ).pushReplacement(MaterialPageRoute(builder: (_) => const AuthPage()));
      }
    } catch (e) {
      debugPrint("Logout error: $e");
    }
  }

  void _handleSearchClick() {
    if (_stage == 0 && _micStage == 0) {
      setState(() {
        _stage = 1;
        _showRecent = true;
      });
    } else if (_stage == 1 && _micStage == 0) {
      setState(() {
        _showRecent = true;
      });
    }
  }

  Future<void> _handleSubmitted(String text) async {
    final query = text.trim();
    if (query.isNotEmpty) {
      setState(() {
        _stage = 2;
        _isVerifying = true;
        _verificationResult = null;
        _showRecent = false;
      });
      // Unfocus keyboard
      _searchFocus.unfocus();

      final user = FirebaseAuth.instance.currentUser;
      if (user != null) {
        await saveRecentSearch(user.uid, query);
        setState(() {
          _recentSearches.removeWhere((item) => item == query);
          _recentSearches.insert(0, query);
          if (_recentSearches.length > 3) {
            _recentSearches = _recentSearches.sublist(0, 3);
          }
        });
      }

      final result = await verifyTitle(query);
      if (mounted) {
        setState(() {
          _isVerifying = false;
          _verificationResult = result;
        });
      }
    }
  }

  void _startSilenceTimer() {
    _silenceTimer?.cancel();
    _silenceTimer = Timer(const Duration(milliseconds: 2500), () {
      _stopListening();
    });
  }

  void _stopListening() async {
    _silenceTimer?.cancel();
    if (_speech.isListening) {
      await _speech.stop();
    }

    if (mounted && _micStage > 0) {
      setState(() {
        _micStage = 0;
        if (_transcript.trim().isNotEmpty) {
          _searchController.text = _transcript;
          _handleSubmitted(_transcript);
        }
        _transcript = '';
      });
    }
  }

  void _handleMicClick() async {
    if (_micStage == 0) {
      bool available = await _speech.initialize(
        onStatus: (val) {
          if (val == 'done' || val == 'notListening') {
            _stopListening();
          }
        },
        onError: (val) {
          debugPrint('Speech error: $val');
          _stopListening();
        },
      );
      if (available) {
        setState(() {
          _micStage = 1;
          if (_stage == 0) {
            _stage = 1;
          }
        });
      }
    } else if (_micStage == 2) {
      _stopListening();
    } else if (_micStage == 1) {
      setState(() {
        _micStage = 0;
      });
    }
  }

  void _handleLanguageSelect(String langCode) {
    setState(() {
      _micLanguage = langCode;
      _micStage = 2;
      _transcript = '';
    });

    _startSilenceTimer();

    _speech.listen(
      onResult: (val) {
        setState(() {
          _transcript = val.recognizedWords;
          if (val.finalResult) {
            _stopListening();
          }
        });
        if (!val.finalResult) {
          _startSilenceTimer();
        }
      },
      localeId: langCode,
      listenFor: const Duration(seconds: 30),
      cancelOnError: false,
      partialResults: true,
      pauseFor: const Duration(milliseconds: 2500),
    );
  }

  @override
  void dispose() {
    _authSubscription?.cancel();
    _silenceTimer?.cancel();
    _searchController.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = S.of(context);

    // Search bar width - slightly scaled down from hardcoded widths for logic
    final searchWidth = s.wp(0.9);

    return PopScope(
      canPop: _stage == 0,
      onPopInvoked: (didPop) {
        if (!didPop && _stage > 0) {
          setState(() {
            _stage = 0;
            _micStage = 0;
            _showRecent = false;
          });
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFF240a2b),
        body: SafeArea(
          child: GestureDetector(
            onTap: () {
              setState(() => _showRecent = false);
              _searchFocus.unfocus();
            },
            child: Stack(
              children: [
                // Logo
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeInOut,
                  top: _stage == 0 ? s.hp(0.03) : s.hp(0.04),
                  left: _stage == 0 ? s.wp(0.05) : (s.w / 2 - s.wp(0.08)),
                  child: Text(
                    'iterai',
                    style: GoogleFonts.spaceGrotesk(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.0,
                      fontSize: s.sp(0.03),
                    ),
                  ),
                ),

                // Logout Button
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeInOut,
                  top: s.hp(0.02),
                  right: s.wp(0.04),
                  child: AnimatedOpacity(
                    duration: const Duration(milliseconds: 700),
                    opacity: _stage == 0 ? 1.0 : 0.0,
                    child: IgnorePointer(
                      ignoring: _stage != 0,
                      child: ElevatedButton(
                        onPressed: _handleLogout,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: Colors.black,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(s.rad(0.03)),
                          ),
                          padding: EdgeInsets.symmetric(
                            horizontal: s.pad(0.02),
                            vertical: s.pad(0.015),
                          ),
                        ),
                        child: Text(
                          'Log Out',
                          style: GoogleFonts.spaceGrotesk(
                            fontWeight: FontWeight.w600,
                            fontSize: s.sp(0.018),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

                // Tagline
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeInOut,
                  top: _stage == 0 ? s.hp(0.35) : s.hp(0.20),
                  left: 0,
                  right: 0,
                  child: AnimatedOpacity(
                    duration: const Duration(milliseconds: 700),
                    opacity: _stage == 0 ? 1.0 : 0.0,
                    child: IgnorePointer(
                      ignoring: _stage != 0,
                      child: Center(
                        child: Text(
                          'Identity, Guarded.',
                          style: GoogleFonts.oswald(
                            color: Colors.white,
                            fontSize: s.sp(0.05),
                            fontWeight: FontWeight.w500,
                            letterSpacing: 1.5,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

                // Search Bar Container
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeInOut,
                  top: _stage == 0
                      ? s.hp(0.55)
                      : (_stage == 1
                            ? (_micStage > 0
                                  ? s.hp(0.5) - s.hp(0.04)
                                  : s.hp(0.5) - s.hp(0.04))
                            : s.hp(0.20)),
                  left: (s.w - searchWidth) / 2,
                  width: searchWidth,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Language Selection or Transcript Popover
                      if (_micStage == 1)
                        Container(
                          width: searchWidth * 0.8,
                          margin: EdgeInsets.only(bottom: s.hp(0.02)),
                          decoration: BoxDecoration(
                            color: Colors.black87,
                            borderRadius: BorderRadius.circular(s.rad(0.03)),
                            border: Border.all(color: Colors.white24, width: 1),
                          ),
                          child: Column(
                            children: [
                              ListTile(
                                title: Center(
                                  child: Text(
                                    'Hindi',
                                    style: GoogleFonts.spaceGrotesk(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ),
                                onTap: () => _handleLanguageSelect('hi_IN'),
                              ),
                              const Divider(color: Colors.white24, height: 1),
                              ListTile(
                                title: Center(
                                  child: Text(
                                    'English',
                                    style: GoogleFonts.spaceGrotesk(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ),
                                onTap: () => _handleLanguageSelect('en_US'),
                              ),
                            ],
                          ),
                        )
                      else if (_micStage == 2)
                        Container(
                          width: searchWidth * 0.9,
                          constraints: BoxConstraints(minHeight: s.hp(0.12)),
                          margin: EdgeInsets.only(bottom: s.hp(0.02)),
                          padding: EdgeInsets.all(s.pad(0.03)),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0a0a0a),
                            borderRadius: BorderRadius.circular(s.rad(0.03)),
                            border: Border.all(
                              color: Colors.grey[800]!,
                              width: 1,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black45,
                                blurRadius: s.rad(0.02),
                                offset: Offset(0, s.rad(0.01)),
                              ),
                            ],
                          ),
                          child: Center(
                            child: Text(
                              _transcript.isEmpty
                                  ? 'Listening...'
                                  : _transcript,
                              textAlign: TextAlign.center,
                              style: GoogleFonts.spaceGrotesk(
                                color: _transcript.isEmpty
                                    ? Colors.grey[500]
                                    : Colors.white,
                                fontSize: s.sp(0.025),
                                fontWeight: FontWeight.w300,
                              ),
                            ),
                          ),
                        ),

                      // The Input field
                      Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFF1a1a1b),
                          borderRadius: BorderRadius.circular(s.rad(0.04)),
                          border: Border.all(color: Colors.white, width: 2),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black26,
                              blurRadius: s.rad(0.01),
                              offset: Offset(0, s.rad(0.005)),
                            ),
                          ],
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Padding(
                                padding: EdgeInsets.only(
                                  left: s.pad(0.03),
                                  right: s.pad(0.015),
                                ),
                                child: TextField(
                                  controller: _searchController,
                                  focusNode: _searchFocus,
                                  onTap: _handleSearchClick,
                                  onSubmitted: _handleSubmitted,
                                  onChanged: (val) {
                                    if (_micStage == 0) {
                                      setState(() => _showRecent = true);
                                    }
                                  },
                                  readOnly: _micStage > 0,
                                  style: GoogleFonts.spaceGrotesk(
                                    color: Colors.white,
                                    fontSize: s.sp(0.02),
                                  ),
                                  decoration: InputDecoration(
                                    hintText: _micStage == 1
                                        ? "Select Language"
                                        : _micStage == 2
                                        ? "You Can Speak Now"
                                        : "Enter proposed publication title...",
                                    hintStyle: GoogleFonts.spaceGrotesk(
                                      color: Colors.grey[400],
                                      fontSize: s.sp(0.018),
                                    ),
                                    border: InputBorder.none,
                                    contentPadding: EdgeInsets.symmetric(
                                      vertical: s.pad(0.02),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            Padding(
                              padding: EdgeInsets.only(right: s.pad(0.01)),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  if (_micStage == 2)
                                    Container(
                                      padding: EdgeInsets.symmetric(
                                        horizontal: s.wp(0.02),
                                        vertical: s.hp(0.005),
                                      ),
                                      margin: EdgeInsets.only(
                                        right: s.wp(0.02),
                                      ),
                                      decoration: BoxDecoration(
                                        color: const Color(0xFF5c24f9),
                                        borderRadius: BorderRadius.circular(
                                          s.rad(0.03),
                                        ),
                                      ),
                                      child: Text(
                                        _micLanguage == 'en_US'
                                            ? 'English'
                                            : 'Hindi',
                                        style: GoogleFonts.spaceGrotesk(
                                          color: Colors.white,
                                          fontSize: s.sp(0.015),
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    ),
                                  if (_stage != 2)
                                    GestureDetector(
                                      onTap: _handleMicClick,
                                      child: Container(
                                        padding: EdgeInsets.all(s.pad(0.015)),
                                        decoration: BoxDecoration(
                                          color: _micStage > 0
                                              ? const Color(0xFF5c24f9)
                                              : Colors.transparent,
                                          shape: BoxShape.circle,
                                        ),
                                        child: Icon(
                                          Icons.mic,
                                          color: _micStage > 0
                                              ? Colors.white
                                              : Colors.grey[400],
                                          size: s.sp(0.025),
                                        ),
                                      ),
                                    ),
                                  if (_stage != 2)
                                    GestureDetector(
                                      onTap: () => _handleSubmitted(
                                        _searchController.text,
                                      ),
                                      child: Padding(
                                        padding: EdgeInsets.all(s.pad(0.015)),
                                        child: Icon(
                                          Icons.search,
                                          color: Colors.white,
                                          size: s.sp(0.025),
                                        ),
                                      ),
                                    ),
                                  if (_isVerifying)
                                    const Padding(
                                      padding: EdgeInsets.all(8.0),
                                      child: SizedBox(
                                        width: 20,
                                        height: 20,
                                        child: CircularProgressIndicator(
                                          color: Colors.white,
                                          strokeWidth: 2,
                                        ),
                                      ),
                                    )
                                  else if (_verificationResult != null &&
                                      _stage == 2)
                                    GestureDetector(
                                      onTap: () {
                                        setState(() {
                                          _stage = 1;
                                          _micStage = 1;
                                          _searchController.clear();
                                        });
                                      },
                                      child: Padding(
                                        padding: EdgeInsets.all(s.pad(0.015)),
                                        child: Icon(
                                          Icons.mic,
                                          color: Colors.grey[400],
                                          size: s.sp(0.025),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),

                      // Recent Searches Dropdown
                      if (_stage == 1 &&
                          _showRecent &&
                          _micStage == 0 &&
                          _recentSearches.isNotEmpty)
                        Align(
                          alignment: Alignment.topLeft,
                          child: Container(
                            width: searchWidth * 0.8,
                            margin: EdgeInsets.only(
                              top: s.hp(0.015),
                              left: s.wp(0.04),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: _recentSearches.map((item) {
                                return GestureDetector(
                                  onTap: () {
                                    _searchController.text = item;
                                    _handleSubmitted(item);
                                  },
                                  child: Container(
                                    padding: EdgeInsets.symmetric(
                                      horizontal: s.pad(0.03),
                                      vertical: s.pad(0.015),
                                    ),
                                    margin: EdgeInsets.only(bottom: s.hp(0.01)),
                                    decoration: BoxDecoration(
                                      color: Colors.white.withOpacity(0.3),
                                      borderRadius: BorderRadius.only(
                                        topLeft: Radius.circular(s.rad(0.01)),
                                        topRight: Radius.circular(s.rad(0.03)),
                                        bottomLeft: Radius.circular(
                                          s.rad(0.03),
                                        ),
                                        bottomRight: Radius.circular(
                                          s.rad(0.03),
                                        ),
                                      ),
                                    ),
                                    child: Text(
                                      item,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.spaceGrotesk(
                                        color: Colors.white.withOpacity(0.9),
                                        fontWeight: FontWeight.w500,
                                        fontSize: s.sp(0.018),
                                      ),
                                    ),
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),

                // Results Rectangle
                AnimatedPositioned(
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeInOut,
                  top: _stage == 2 ? s.hp(0.28) : s.hp(0.45),
                  left: (s.w - searchWidth) / 2,
                  width: searchWidth,
                  height: s.hp(0.55),
                  child: AnimatedOpacity(
                    duration: const Duration(milliseconds: 700),
                    opacity: _stage == 2 ? 1.0 : 0.0,
                    child: IgnorePointer(
                      ignoring: _stage != 2,
                      child: Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFF1a1a1b),
                          borderRadius: BorderRadius.circular(s.rad(0.03)),
                          border: Border.all(color: Colors.white, width: 2),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black45,
                              blurRadius: s.rad(0.02),
                              offset: Offset(0, s.rad(0.01)),
                            ),
                          ],
                        ),
                        padding: EdgeInsets.all(s.pad(0.03)),
                        child: _isVerifying
                            ? const Center(
                                child: CircularProgressIndicator(
                                  color: Colors.white,
                                ),
                              )
                            : _verificationResult != null
                            ? _buildResultContent(s)
                            : const SizedBox.shrink(),
                      ),
                    ),
                  ),
                ),

                // Footer
                Positioned(
                  bottom: s.hp(0.02),
                  left: 0,
                  right: 0,
                  child: Center(
                    child: Text(
                      '2026 iterai | All Rights Reserved',
                      style: GoogleFonts.spaceGrotesk(
                        color: Colors.grey[500],
                        fontSize: s.sp(0.015),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildResultContent(S s) {
    final res = _verificationResult!;
    final isRejected =
        res['is_rejected'] == true || res['status'] == 'rejected';
    final isServerError = res['feedback'] == 'Service Unavailable';
    final prob = res['verification_probability'] ?? 0.0;
    final sim = res['similarity_percentage'] ?? 0.0;
    final feedback = res['feedback'] ?? '';
    final reasons =
        (res['rejection_reasons'] as List<dynamic>?)
            ?.map((e) => e.toString())
            .toList() ??
        [];

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                isServerError
                    ? Icons.warning_amber_rounded
                    : Icons.check_circle_outline,
                color: isServerError ? Colors.redAccent : Colors.greenAccent,
                size: s.sp(0.03),
              ),
              SizedBox(width: s.wp(0.02)),
              Expanded(
                child: Text(
                  isServerError
                      ? 'Verification Failed'
                      : 'Verified Successfully',
                  style: GoogleFonts.spaceGrotesk(
                    color: isServerError
                        ? Colors.redAccent
                        : Colors.greenAccent,
                    fontSize: s.sp(0.025),
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: s.hp(0.02)),
          _buildStatRow('Probability:', '${(prob).toStringAsFixed(1)}%', s),
          SizedBox(height: s.hp(0.01)),
          _buildStatRow('Similarity:', '${(sim).toStringAsFixed(1)}%', s),
          SizedBox(height: s.hp(0.02)),
          Text(
            'Feedback:',
            style: GoogleFonts.spaceGrotesk(
              color: Colors.white,
              fontSize: s.sp(0.020),
              fontWeight: FontWeight.w600,
            ),
          ),
          SizedBox(height: s.hp(0.005)),
          Text(
            feedback,
            style: GoogleFonts.spaceGrotesk(
              color: isServerError
                  ? Colors.redAccent
                  : (isRejected ? Colors.redAccent : Colors.greenAccent),
              fontSize: s.sp(0.024),
            ),
          ),
          if (reasons.isNotEmpty) ...[
            SizedBox(height: s.hp(0.02)),
            Text(
              'Reasons:',
              style: GoogleFonts.spaceGrotesk(
                color: Colors.white,
                fontSize: s.sp(0.020),
                fontWeight: FontWeight.w600,
              ),
            ),
            SizedBox(height: s.hp(0.005)),
            ...reasons.map(
              (r) => Padding(
                padding: EdgeInsets.only(bottom: s.hp(0.005)),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '• ',
                      style: GoogleFonts.spaceGrotesk(
                        color: Colors.white70,
                        fontSize: s.sp(0.024),
                      ),
                    ),
                    Expanded(
                      child: Text(
                        r,
                        style: GoogleFonts.spaceGrotesk(
                          color: Colors.white70,
                          fontSize: s.sp(0.024),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildStatRow(String label, String value, S s) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: GoogleFonts.spaceGrotesk(
            color: Colors.grey[400],
            fontSize: s.sp(0.020),
          ),
        ),
        Text(
          value,
          style: GoogleFonts.spaceGrotesk(
            color: Colors.white,
            fontSize: s.sp(0.020),
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}
