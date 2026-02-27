import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../models/auth_model.dart';
import '../models/db_model.dart';
import '../size.dart';
import 'home.dart';

class AuthPage extends StatefulWidget {
  const AuthPage({super.key});

  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> {
  bool _isLogin = true;
  String _email = '';
  String _password = '';
  String _confirmPassword = '';
  String _error = '';

  final FocusNode _emailFocus = FocusNode();
  final FocusNode _passwordFocus = FocusNode();
  final FocusNode _confirmFocus = FocusNode();

  bool get _isFormValid =>
      _email.trim().isNotEmpty &&
      _password.trim().isNotEmpty &&
      (_isLogin ? true : _confirmPassword.trim().isNotEmpty);

  Future<void> _handleSubmit() async {
    setState(() {
      _error = '';
    });

    try {
      if (_isLogin) {
        await logIn(_email, _password);
        if (mounted) {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const HomePage()),
          );
        }
      } else {
        if (_password != _confirmPassword) {
          setState(() {
            _error = 'Passwords do not match';
          });
          return;
        }
        final user = await signUp(_email, _password);
        if (user != null) {
          await saveUserToDB(user.uid, user.email);
          if (mounted) {
            Navigator.of(context).pushReplacement(
              MaterialPageRoute(builder: (_) => const HomePage()),
            );
          }
        }
      }
    } catch (err) {
      if (mounted) {
        setState(() {
          _error = err.toString().replaceAll("Exception: ", "");
        });
      }
    }
  }

  Widget _buildTextField({
    required String hint,
    required bool isPassword,
    required ValueChanged<String> onChanged,
    required FocusNode focusNode,
    VoidCallback? onSubmitted,
    required S s,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(s.rad(0.04)),
        border: Border.all(color: Colors.grey.shade400, width: 1.0),
      ),
      child: TextField(
        focusNode: focusNode,
        obscureText: isPassword,
        style: GoogleFonts.spaceGrotesk(
          color: Colors.white,
          fontSize: s.sp(0.02),
        ),
        decoration: InputDecoration(
          hintText: hint,
          hintStyle: GoogleFonts.spaceGrotesk(
            color: Colors.white70,
            fontSize: s.sp(0.02),
          ),
          border: InputBorder.none,
          contentPadding: EdgeInsets.symmetric(
            horizontal: s.pad(0.028),
            vertical: s.pad(0.016),
          ),
        ),
        onChanged: (v) {
          onChanged(v);
          setState(() {}); // trigger rebuild to check _isFormValid
        },
        onSubmitted: (_) {
          if (onSubmitted != null) {
            onSubmitted();
          }
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = S.of(context);

    // Completely isolated mobile-only widget structure as requested.
    return Scaffold(
      backgroundColor: const Color(0xFF240a2b),
      body: SafeArea(
        child: Padding(
          padding: EdgeInsets.all(s.pad(0.016)),
          child: Container(
            width: double.infinity,
            decoration: BoxDecoration(
              color: const Color(0xFF1a1a1b),
              borderRadius: BorderRadius.circular(s.rad(0.06)),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.5),
                  blurRadius: s.rad(0.02),
                  offset: Offset(0, s.rad(0.01)),
                ),
              ],
            ),
            padding: EdgeInsets.symmetric(
              horizontal: s.pad(0.024),
              vertical: s.pad(0.04),
            ),
            child: Column(
              children: [
                Text(
                  'iterai',
                  style: GoogleFonts.spaceGrotesk(
                    color: Colors.white,
                    fontSize: s.sp(0.04),
                    fontWeight: FontWeight.bold,
                    letterSpacing: 2.0,
                  ),
                ),
                const Spacer(),
                Text(
                  _isLogin ? 'Log In' : 'Sign Up',
                  style: GoogleFonts.spaceGrotesk(
                    color: Colors.white,
                    fontSize: s.sp(0.045),
                    fontWeight: FontWeight.w500,
                  ),
                ),
                SizedBox(height: s.hp(0.03)),
                _buildFormFields(s),
                const Spacer(),
                // The Arrow Capsule button you requested:
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _isFormValid ? _handleSubmit : null,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: Colors.black,
                      disabledBackgroundColor: Colors.white.withOpacity(0.3),
                      disabledForegroundColor: Colors.black.withOpacity(0.3),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(s.rad(0.04)),
                      ),
                      padding: EdgeInsets.symmetric(vertical: s.pad(0.02)),
                    ),
                    child: Icon(
                      Icons.arrow_forward,
                      color: Colors.black,
                      size: s.sp(0.03),
                    ),
                  ),
                ),
                SizedBox(height: s.hp(0.02)),
                _buildToggleText(s),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildFormFields(S s) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _buildTextField(
          hint: 'Email',
          isPassword: false,
          onChanged: (v) => _email = v,
          focusNode: _emailFocus,
          onSubmitted: () => _passwordFocus.requestFocus(),
          s: s,
        ),
        SizedBox(height: s.hp(0.015)),
        _buildTextField(
          hint: 'Password',
          isPassword: true,
          onChanged: (v) => _password = v,
          focusNode: _passwordFocus,
          onSubmitted: () {
            if (_isLogin) {
              if (_isFormValid) _handleSubmit();
            } else {
              _confirmFocus.requestFocus();
            }
          },
          s: s,
        ),
        if (!_isLogin) ...[
          SizedBox(height: s.hp(0.015)),
          _buildTextField(
            hint: 'Confirm Password',
            isPassword: true,
            onChanged: (v) => _confirmPassword = v,
            focusNode: _confirmFocus,
            onSubmitted: () {
              if (_isFormValid) _handleSubmit();
            },
            s: s,
          ),
        ],
        if (_error.isNotEmpty) ...[
          SizedBox(height: s.hp(0.015)),
          Text(
            _error,
            style: GoogleFonts.spaceGrotesk(
              color: Colors.red,
              fontSize: s.sp(0.014),
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ],
    );
  }

  Widget _buildToggleText(S s) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(
          _isLogin ? "Don't Have An Account? " : "Already Have An Account? ",
          style: GoogleFonts.spaceGrotesk(
            color: Colors.white,
            fontSize: s.sp(0.018),
          ),
        ),
        MouseRegion(
          cursor: SystemMouseCursors.click,
          child: GestureDetector(
            onTap: () {
              setState(() {
                _isLogin = !_isLogin;
                _error = '';
                _email = '';
                _password = '';
                _confirmPassword = '';
              });
            },
            child: Text(
              _isLogin ? "sign up" : "log in",
              style: GoogleFonts.spaceGrotesk(
                color: Colors.blue[600],
                fontSize: s.sp(0.018),
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
